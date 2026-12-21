"""Bounded, session-isolated, expiring in-memory conversation memory store.

IMPORTANT LIMITATION:
This store holds conversation turns purely in local Python process memory. History is cleared
upon process restart and is NOT shared across multiple backend workers or replicas. Durable
PostgreSQL-backed conversation persistence will be implemented in subsequent tasks.
"""

import secrets
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass, field


@dataclass(frozen=True)
class MemoryTurn:
    """Single immutable conversation turn stored in temporary memory."""

    role: str
    content: str


@dataclass
class _SessionBucket:
    turns: list[MemoryTurn] = field(default_factory=list)
    last_accessed: float = field(default_factory=time.monotonic)


class InMemoryConversationStore:
    """Thread-safe LRU + TTL bounded conversation history manager."""

    def __init__(
        self,
        *,
        max_messages_per_session: int = 20,
        ttl_seconds: int = 1800,
        max_active_sessions: int = 500,
    ) -> None:
        self._max_messages = max_messages_per_session
        self._ttl_seconds = ttl_seconds
        self._max_sessions = max_active_sessions
        self._sessions: OrderedDict[str, _SessionBucket] = OrderedDict()
        self._lock = threading.Lock()

    def _evict_expired(self, now: float) -> None:
        expired_keys = [
            sid
            for sid, bucket in self._sessions.items()
            if (now - bucket.last_accessed) > self._ttl_seconds
        ]
        for sid in expired_keys:
            del self._sessions[sid]

    def resolve_or_create_session(self, requested_session_id: str | None) -> str:
        """Resume active session or mint an unpredictable cryptographic ID (anti-fixation)."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            if requested_session_id and requested_session_id in self._sessions:
                self._sessions.move_to_end(requested_session_id)
                self._sessions[requested_session_id].last_accessed = now
                return requested_session_id

            session_id = f"sess_{secrets.token_urlsafe(24)}"
            while len(self._sessions) >= self._max_sessions:
                self._sessions.popitem(last=False)
            self._sessions[session_id] = _SessionBucket(last_accessed=now)
            return session_id

    def ensure_session(self, server_session_id: str) -> str:
        """Bind a server-minted session ID (such as a demo session) cleanly into memory store."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            if server_session_id in self._sessions:
                self._sessions.move_to_end(server_session_id)
                self._sessions[server_session_id].last_accessed = now
                return server_session_id
            while len(self._sessions) >= self._max_sessions:
                self._sessions.popitem(last=False)
            self._sessions[server_session_id] = _SessionBucket(last_accessed=now)
            return server_session_id

    def get_history(self, session_id: str) -> list[MemoryTurn]:
        """Return a shallow copy of non-expired conversation turns for one session only."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            bucket = self._sessions.get(session_id)
            if bucket is None:
                return []
            bucket.last_accessed = now
            self._sessions.move_to_end(session_id)
            return list(bucket.turns)

    def append_turn(self, session_id: str, user_message: str, model_reply: str) -> None:
        """Append completed user/model turn pair while strictly enforcing FIFO bounds."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            bucket = self._sessions.get(session_id)
            if bucket is None:
                while len(self._sessions) >= self._max_sessions:
                    self._sessions.popitem(last=False)
                bucket = _SessionBucket(last_accessed=now)
                self._sessions[session_id] = bucket
            bucket.last_accessed = now
            self._sessions.move_to_end(session_id)
            bucket.turns.append(MemoryTurn(role="user", content=user_message))
            bucket.turns.append(MemoryTurn(role="model", content=model_reply))
            if len(bucket.turns) > self._max_messages:
                bucket.turns = bucket.turns[-self._max_messages :]

    def reset_session(self, session_id: str) -> bool:
        """Delete an active session cleanly; returns True if an active session existed."""
        with self._lock:
            existed = session_id in self._sessions
            self._sessions.pop(session_id, None)
            return existed

    def has_session(self, session_id: str) -> bool:
        """Check cleanly whether an active, non-expired session exists without creating one."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            return session_id in self._sessions

    def active_session_count(self) -> int:
        """Return count of currently active, non-expired sessions."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            return len(self._sessions)
