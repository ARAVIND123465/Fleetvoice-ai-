"""Bounded, session-isolated in-memory LangGraph checkpoint and run registry.

IMPORTANT LIMITATION:
This checkpointer uses LangGraph's `InMemorySaver` and in-process Python metadata dictionaries.
Workflow states, checkpoints, and run summaries are volatile: they are lost when the FastAPI
server restarts and are NOT shared across multiple backend workers. Durable PostgreSQL-backed
checkpointing (`AsyncPostgresSaver`) will be introduced in future persistence tasks.
"""

import contextlib
import secrets
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass

from langgraph.checkpoint.memory import InMemorySaver

from app.core.exceptions import AgentRunNotFoundError, AgentUnauthorizedError


@dataclass
class _ThreadOwnerRecord:
    thread_id: str
    session_id: str
    scope: str
    last_accessed: float


@dataclass
class StoredAgentRun:
    run_id: str
    session_id: str
    scope: str
    summary: dict
    created_at_epoch: int
    last_accessed: float


class IsolatedAgentCheckpointManager:
    """Manages session-scoped LangGraph threads and sanitized run summaries in memory."""

    def __init__(
        self,
        *,
        checkpoint_enabled: bool = True,
        ttl_seconds: int = 1800,
        max_active_sessions: int = 500,
        max_active_runs: int = 200,
    ) -> None:
        self._checkpoint_enabled = checkpoint_enabled
        self._ttl_seconds = ttl_seconds
        self._max_sessions = max_active_sessions
        self._max_runs = max_active_runs
        self._saver = InMemorySaver() if checkpoint_enabled else None

        self._lock = threading.Lock()
        self._threads: OrderedDict[str, _ThreadOwnerRecord] = OrderedDict()
        self._runs: OrderedDict[str, StoredAgentRun] = OrderedDict()

    @property
    def checkpointer(self) -> InMemorySaver | None:
        """Expose underlying LangGraph InMemorySaver when checkpointing is active."""
        return self._saver

    @property
    def checkpoint_enabled(self) -> bool:
        return self._checkpoint_enabled

    def _evict_expired_locked(self, now: float) -> None:
        expired_sessions = [
            key
            for key, rec in self._threads.items()
            if (now - rec.last_accessed) > self._ttl_seconds
        ]
        for key in expired_sessions:
            rec = self._threads.pop(key)
            self._delete_thread_checkpoint_safe(rec.thread_id)

        expired_runs = [
            rid for rid, r in self._runs.items() if (now - r.last_accessed) > self._ttl_seconds
        ]
        for rid in expired_runs:
            del self._runs[rid]

    def _delete_thread_checkpoint_safe(self, thread_id: str) -> None:
        if self._saver is None:
            return
        delete_fn = getattr(self._saver, "delete_thread", None)
        if callable(delete_fn):
            with contextlib.suppress(Exception):
                delete_fn(thread_id)
        else:
            storage = getattr(self._saver, "storage", None)
            if isinstance(storage, dict):
                storage.pop(thread_id, None)

    @staticmethod
    def _scope_key(scope: str, session_id: str) -> str:
        return f"{scope}:{session_id}"

    def resolve_thread_id(self, *, session_id: str, scope: str) -> str:
        """Bind authorized application session strictly to an unguessable server thread ID."""
        now = time.monotonic()
        key = self._scope_key(scope, session_id)
        with self._lock:
            self._evict_expired_locked(now)
            existing = self._threads.get(key)
            if existing is not None:
                existing.last_accessed = now
                self._threads.move_to_end(key)
                return existing.thread_id

            while len(self._threads) >= self._max_sessions:
                _, evicted = self._threads.popitem(last=False)
                self._delete_thread_checkpoint_safe(evicted.thread_id)

            thread_id = f"thr_{scope}_{secrets.token_urlsafe(18)}"
            self._threads[key] = _ThreadOwnerRecord(
                thread_id=thread_id,
                session_id=session_id,
                scope=scope,
                last_accessed=now,
            )
            return thread_id

    def record_run(self, *, run_id: str, session_id: str, scope: str, summary: dict) -> None:
        """Store sanitized run summary bound strictly to owning session and scope."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired_locked(now)
            while len(self._runs) >= self._max_runs:
                self._runs.popitem(last=False)
            self._runs[run_id] = StoredAgentRun(
                run_id=run_id,
                session_id=session_id,
                scope=scope,
                summary=dict(summary),
                created_at_epoch=int(time.time()),
                last_accessed=now,
            )

    def get_run(
        self,
        *,
        run_id: str,
        session_id: str | None,
        scope: str = "internal",
        require_session_match: bool = True,
    ) -> dict:
        """Return sanitized run summary only if session ownership matches."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired_locked(now)
            stored = self._runs.get(run_id)
            if stored is None:
                raise AgentRunNotFoundError()
            if stored.scope != scope:
                raise AgentUnauthorizedError()
            if require_session_match and (not session_id or stored.session_id != session_id):
                raise AgentUnauthorizedError()
            stored.last_accessed = now
            self._runs.move_to_end(run_id)
            return dict(stored.summary)

    def reset_session(self, *, session_id: str, scope: str = "internal") -> bool:
        """Remove thread checkpoints and cached run summaries belonging exclusively to session."""
        now = time.monotonic()
        key = self._scope_key(scope, session_id)
        with self._lock:
            self._evict_expired_locked(now)
            existed = False
            rec = self._threads.pop(key, None)
            if rec is not None:
                existed = True
                self._delete_thread_checkpoint_safe(rec.thread_id)

            matching_runs = [
                rid
                for rid, r in self._runs.items()
                if r.scope == scope and r.session_id == session_id
            ]
            for rid in matching_runs:
                existed = True
                del self._runs[rid]
            return existed
