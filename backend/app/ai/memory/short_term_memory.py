"""Short-term chronological message store with WebSocket retry dedup & delivery tracking."""

import secrets
import time

from app.ai.memory.base import DeliveryStatus
from app.ai.memory.memory_validator import sanitize_untrusted_memory_text
from app.ai.memory.schemas import MemoryMessageRecord, UnifiedSessionMemory


def append_message_dedup(
    session: UnifiedSessionMemory,
    *,
    role: str,
    content: str,
    language: str,
    turn_id: str | None = None,
    delivery_status: DeliveryStatus = "generated",
    max_message_chars: int = 4000,
    max_recent_messages: int = 12,
    keep_overflow_count: int = 6,
) -> MemoryMessageRecord | None:
    """Append sanitized turn chronologically, ignoring duplicate WebSocket retries."""
    sanitized = sanitize_untrusted_memory_text(content, max_chars=max_message_chars)
    if not sanitized:
        return None

    norm_content = " ".join(sanitized.lower().split())
    dedup_key = f"{turn_id}:{role}" if turn_id else f"{role}:{norm_content}"

    for existing in reversed(session.recent_messages[-6:]):
        if turn_id and existing.turn_id == turn_id and existing.role == role:
            # Update delivery status (e.g., partial_interrupted or delivered_audio) in place
            existing.content = sanitized
            existing.delivery_status = delivery_status
            return existing
        if (
            not turn_id
            and existing.role == role
            and " ".join(existing.content.lower().split()) == norm_content
            and (int(time.time()) - existing.timestamp_epoch) <= 10
        ):
            existing.delivery_status = delivery_status
            return existing

    record = MemoryMessageRecord(
        message_id=f"msg_{secrets.token_hex(6)}",
        turn_id=turn_id,
        role="assistant" if role == "assistant" else "user",
        content=sanitized,
        language=language,
        timestamp_epoch=int(time.time()),
        delivery_status=delivery_status,
        dedup_key=dedup_key,
    )
    session.recent_messages.append(record)
    # Soft bound allowing overflow messages to trigger summarization cleanly before eviction
    hard_cap = max_recent_messages + max(4, keep_overflow_count)
    if len(session.recent_messages) > hard_cap:
        session.recent_messages = session.recent_messages[-hard_cap:]
    session.memory_version += 1
    return record


def mark_turn_delivery_status(
    session: UnifiedSessionMemory,
    *,
    turn_id: str | None,
    delivery_status: DeliveryStatus,
    partial_text: str | None = None,
) -> bool:
    """Update delivery state of assistant response (distinguishing heard vs interrupted audio)."""
    target: MemoryMessageRecord | None = None
    for msg in reversed(session.recent_messages):
        if msg.role != "assistant":
            continue
        if turn_id and msg.turn_id == turn_id:
            target = msg
            break
        if turn_id is None:
            target = msg
            break

    if target is None:
        return False

    target.delivery_status = delivery_status
    if delivery_status == "partial_interrupted" and partial_text is not None:
        cleaned = sanitize_untrusted_memory_text(partial_text)
        target.content = (
            f"{cleaned} [audio interrupted before listener finished hearing]"
            if cleaned
            else "[assistant reply interrupted before playback]"
        )
    session.memory_version += 1
    return True
