"""Session retention, TTL bounds & public demo isolation rules."""

from dataclasses import dataclass

from app.ai.memory.base import MemoryConfigSnapshot, MemoryScope


@dataclass(frozen=True)
class SessionRetentionLimits:
    """Effective memory caps adjusted strictly downward for unauthenticated demo traffic."""

    ttl_seconds: int
    max_recent_messages: int
    max_entities: int
    summarization_allowed: bool


def resolve_retention_limits(
    *,
    config: MemoryConfigSnapshot,
    scope: MemoryScope,
    demo_ttl_seconds: int | None = None,
    demo_max_turns: int | None = None,
) -> SessionRetentionLimits:
    """Enforce stricter retention & message bounds for public website demo visitors."""
    if scope == "public_demo":
        ttl = min(config.session_ttl_seconds, demo_ttl_seconds or 180)
        msgs = min(config.max_recent_messages, max(4, (demo_max_turns or 6) * 2))
        return SessionRetentionLimits(
            ttl_seconds=ttl,
            max_recent_messages=msgs,
            max_entities=min(config.max_entities_per_session, 15),
            summarization_allowed=False,
        )

    return SessionRetentionLimits(
        ttl_seconds=config.session_ttl_seconds,
        max_recent_messages=config.max_recent_messages,
        max_entities=config.max_entities_per_session,
        summarization_allowed=config.summarization_enabled,
    )
