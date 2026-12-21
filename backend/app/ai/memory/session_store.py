"""Bounded, session-isolated, expiring in-memory unified conversation store.

IMPORTANT LIMITATION:
All memory structures live purely in single-process Python memory. History, entities, summaries,
and checkpoints are cleared on server restart and NOT shared across multiple backend workers.
Durable PostgreSQL persistence will replace this in upcoming database tasks.
"""

import secrets
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass

from app.ai.memory.base import MemoryConfigSnapshot, MemoryScope
from app.ai.memory.cleanup import evict_lru_if_full, purge_expired_sessions
from app.ai.memory.retention_policy import resolve_retention_limits
from app.ai.memory.schemas import UnifiedSessionMemory
from app.ai.memory.short_term_memory import append_message_dedup


@dataclass(frozen=True)
class MemoryTurn:
    """Compatibility turn projection returned by get_history()."""

    role: str
    content: str


class InMemoryConversationStore:
    """Authoritative thread-safe LRU+TTL session backing store with per-session locks."""

    def __init__(
        self,
        *,
        max_messages_per_session: int = 20,
        ttl_seconds: int = 1800,
        max_active_sessions: int = 100,
        max_message_characters: int = 4000,
        demo_ttl_seconds: int | None = None,
        demo_max_turns: int | None = None,
    ) -> None:
        self._max_messages = max_messages_per_session
        self._ttl_seconds = ttl_seconds
        self._max_sessions = max_active_sessions
        self._max_message_characters = max_message_characters
        self._demo_ttl_seconds = demo_ttl_seconds
        self._demo_max_turns = demo_max_turns

        self._sessions: OrderedDict[str, UnifiedSessionMemory] = OrderedDict()
        self._session_locks: dict[str, threading.RLock] = {}
        self._lock = threading.RLock()
        self._cleanup_evictions = 0
        self._checkpoint_manager = None
        self._language_context = None

    def attach_linked_managers(
        self,
        *,
        checkpoint_manager=None,
        language_context=None,
    ) -> None:
        """Bind companion managers so expiration and reset clear checkpoints symmetrically."""
        with self._lock:
            self._checkpoint_manager = checkpoint_manager
            self._language_context = language_context

    def get_session_lock(self, session_id: str) -> threading.RLock:
        """Return re-entrant lock isolated cleanly to one session ID."""
        with self._lock:
            return self._session_locks.setdefault(session_id, threading.RLock())

    @property
    def cleanup_eviction_count(self) -> int:
        with self._lock:
            return self._cleanup_evictions

    def active_session_count(self) -> int:
        with self._lock:
            self._evict_expired_locked(time.monotonic())
            return len(self._sessions)

    def has_session(self, session_id: str) -> bool:
        """Return True iff session exists and has not expired."""
        now_mono = time.monotonic()
        with self._lock:
            self._evict_expired_locked(now_mono)
            return session_id in self._sessions

    def _evict_expired_locked(self, now_monotonic: float) -> int:
        evicted = purge_expired_sessions(
            sessions=self._sessions,
            now_monotonic=now_monotonic,
            default_ttl_seconds=self._ttl_seconds,
            checkpoint_manager=self._checkpoint_manager,
            language_context=self._language_context,
        )
        if evicted > 0:
            self._cleanup_evictions += evicted
            stale_locks = [sid for sid in self._session_locks if sid not in self._sessions]
            for sid in stale_locks:
                del self._session_locks[sid]
        return evicted

    def _new_session_record(
        self,
        *,
        session_id: str,
        scope: MemoryScope,
        now_monotonic: float,
    ) -> UnifiedSessionMemory:
        now_epoch = int(time.time())
        cfg_snap = MemoryConfigSnapshot(
            enabled=True,
            max_recent_messages=self._max_messages,
            max_context_tokens=6000,
            summary_max_tokens=500,
            summary_trigger_tokens=4000,
            session_ttl_seconds=self._ttl_seconds,
            max_sessions=self._max_sessions,
            max_entities_per_session=50,
            max_message_characters=self._max_message_characters,
            summarization_enabled=scope != "public_demo",
            persistence_enabled=False,
        )
        limits = resolve_retention_limits(
            config=cfg_snap,
            scope=scope,
            demo_ttl_seconds=self._demo_ttl_seconds,
            demo_max_turns=self._demo_max_turns,
        )
        return UnifiedSessionMemory(
            session_id=session_id,
            scope=scope,
            created_at_epoch=now_epoch,
            last_activity_epoch=now_epoch,
            expires_at_epoch=now_epoch + limits.ttl_seconds,
            last_accessed_monotonic=now_monotonic,
        )

    def resolve_or_create_session(
        self,
        requested_session_id: str | None,
        *,
        scope: MemoryScope = "internal",
    ) -> str:
        """Resume active scoped session or mint an unpredictable cryptographic ID."""
        now_mono = time.monotonic()
        with self._lock:
            self._evict_expired_locked(now_mono)
            if requested_session_id and requested_session_id in self._sessions:
                rec = self._sessions[requested_session_id]
                if rec.scope == scope:
                    self._sessions.move_to_end(requested_session_id)
                    rec.last_accessed_monotonic = now_mono
                    rec.last_activity_epoch = int(time.time())
                    return requested_session_id

            lru_evicted = evict_lru_if_full(
                sessions=self._sessions,
                max_sessions=self._max_sessions,
                checkpoint_manager=self._checkpoint_manager,
                language_context=self._language_context,
            )
            self._cleanup_evictions += lru_evicted

            session_id = f"sess_{secrets.token_urlsafe(24)}"
            self._sessions[session_id] = self._new_session_record(
                session_id=session_id,
                scope=scope,
                now_monotonic=now_mono,
            )
            return session_id

    def ensure_session(
        self,
        server_session_id: str,
        *,
        scope: MemoryScope | None = None,
    ) -> str:
        """Bind a server-minted ID (e.g., demo_*) cleanly without cross-scope hijack."""
        resolved_scope: MemoryScope = scope or (
            "public_demo" if server_session_id.startswith("demo_") else "internal"
        )
        now_mono = time.monotonic()
        with self._lock:
            self._evict_expired_locked(now_mono)
            existing = self._sessions.get(server_session_id)
            if existing is not None:
                if existing.scope != resolved_scope:
                    return self.resolve_or_create_session(None, scope=resolved_scope)
                self._sessions.move_to_end(server_session_id)
                existing.last_accessed_monotonic = now_mono
                existing.last_activity_epoch = int(time.time())
                return server_session_id

            lru_evicted = evict_lru_if_full(
                sessions=self._sessions,
                max_sessions=self._max_sessions,
                checkpoint_manager=self._checkpoint_manager,
                language_context=self._language_context,
            )
            self._cleanup_evictions += lru_evicted

            self._sessions[server_session_id] = self._new_session_record(
                session_id=server_session_id,
                scope=resolved_scope,
                now_monotonic=now_mono,
            )
            return server_session_id

    def get_session(
        self,
        session_id: str,
        *,
        scope: MemoryScope | None = None,
    ) -> UnifiedSessionMemory | None:
        """Return live session bucket after eviction check, enforcing scope if provided."""
        now_mono = time.monotonic()
        with self._lock:
            self._evict_expired_locked(now_mono)
            rec = self._sessions.get(session_id)
            if rec is None:
                return None
            if scope is not None and rec.scope != scope:
                return None
            rec.last_accessed_monotonic = now_mono
            self._sessions.move_to_end(session_id)
            return rec

    def get_history(self, session_id: str) -> list[MemoryTurn]:
        """Return shallow projection of chronological turns for LLM callers."""
        rec = self.get_session(session_id)
        if rec is None:
            return []
        return [
            MemoryTurn(role="model" if m.role == "assistant" else "user", content=m.content)
            for m in rec.recent_messages[-self._max_messages :]
        ]

    def append_turn(
        self,
        session_id: str,
        user_message: str,
        model_reply: str,
        *,
        language: str = "en-IN",
        turn_id: str | None = None,
        delivery_status: str = "generated",
    ) -> None:
        """Append completed user/model turn pair cleanly using dedup safeguards."""
        scope: MemoryScope = "public_demo" if session_id.startswith("demo_") else "internal"
        sid = self.ensure_session(session_id, scope=scope)
        rec = self.get_session(sid)
        if rec is None:
            return

        sess_lock = self.get_session_lock(sid)
        with sess_lock:
            append_message_dedup(
                rec,
                role="user",
                content=user_message,
                language=language,
                turn_id=turn_id,
                delivery_status="delivered_text",
                max_message_chars=self._max_message_characters,
                max_recent_messages=self._max_messages,
                keep_overflow_count=0,
            )
            append_message_dedup(
                rec,
                role="assistant",
                content=model_reply,
                language=language,
                turn_id=turn_id,
                delivery_status=delivery_status,  # type: ignore[arg-type]
                max_message_chars=self._max_message_characters,
                max_recent_messages=self._max_messages,
                keep_overflow_count=0,
            )
            rec.last_activity_epoch = int(time.time())

    def reset_session(self, session_id: str) -> bool:
        """Delete session cleanly from memory & linked checkpoints."""
        with self._lock:
            rec = self._sessions.pop(session_id, None)
            self._session_locks.pop(session_id, None)
            if rec is None:
                return False
            self._cleanup_evictions += 1
            if self._checkpoint_manager is not None:
                self._checkpoint_manager.reset_session(session_id=session_id, scope=rec.scope)
            if self._language_context is not None:
                self._language_context.reset_session(session_id)
            return True

    def expire_all_stale_now(self) -> int:
        """Force immediate sweep of expired sessions (used in lifecycle maintenance & tests)."""
        with self._lock:
            return self._evict_expired_locked(time.monotonic())
