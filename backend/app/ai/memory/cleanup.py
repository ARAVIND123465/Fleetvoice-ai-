"""Memory expiration, eviction & synchronized checkpoint cleanup utilities."""

from collections import OrderedDict
from typing import Any

from app.ai.memory.schemas import UnifiedSessionMemory


def purge_expired_sessions(
    *,
    sessions: OrderedDict[str, UnifiedSessionMemory],
    now_monotonic: float,
    default_ttl_seconds: int,
    checkpoint_manager: Any | None = None,
    language_context: Any | None = None,
) -> int:
    """Evict expired temporary sessions across memory, language state & LangGraph checkpoints."""
    expired_ids = [
        sid
        for sid, rec in sessions.items()
        if (now_monotonic - rec.last_accessed_monotonic) > default_ttl_seconds
        or rec.expires_at_epoch <= 0
    ]
    # Also check wall-clock expiration per scoped TTL (strict demo TTL respected)
    import time

    now_epoch = int(time.time())
    for sid, rec in sessions.items():
        if rec.expires_at_epoch <= now_epoch and sid not in expired_ids:
            expired_ids.append(sid)

    for sid in expired_ids:
        rec = sessions.pop(sid, None)
        if rec is not None:
            if checkpoint_manager is not None:
                checkpoint_manager.reset_session(session_id=sid, scope=rec.scope)
            if language_context is not None:
                language_context.reset_session(sid)
    return len(expired_ids)


def evict_lru_if_full(
    *,
    sessions: OrderedDict[str, UnifiedSessionMemory],
    max_sessions: int,
    checkpoint_manager: Any | None = None,
    language_context: Any | None = None,
) -> int:
    """Evict oldest idle sessions when active sessions hit MEMORY_MAX_SESSIONS."""
    evicted = 0
    while len(sessions) >= max_sessions:
        sid, rec = sessions.popitem(last=False)
        evicted += 1
        if checkpoint_manager is not None:
            checkpoint_manager.reset_session(session_id=sid, scope=rec.scope)
        if language_context is not None:
            language_context.reset_session(sid)
    return evicted
