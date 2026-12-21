"""Language preference synchronization inside unified session memory."""

import time
from typing import Literal

from app.ai.memory.schemas import UnifiedSessionMemory


def sync_language_memory(
    session: UnifiedSessionMemory,
    *,
    preferred_language: str | None = None,
    language_mode: Literal["auto", "manual"] | None = None,
    detected_language: str | None = None,
) -> None:
    """Update language preference without discarding active workflow or confirmed IDs."""
    if preferred_language:
        session.language_preference = preferred_language
    if language_mode:
        session.language_mode = language_mode
    if detected_language:
        session.detected_language = detected_language
    session.last_activity_epoch = int(time.time())
    session.memory_version += 1
