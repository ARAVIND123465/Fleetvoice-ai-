"""Summary state helpers preserving confirmed facts independently of summary prose."""

import time

from app.ai.memory.memory_validator import sanitize_summary_text
from app.ai.memory.schemas import ConversationSummaryRecord, UnifiedSessionMemory
from app.ai.memory.token_manager import estimate_text_tokens


def apply_validated_summary(
    session: UnifiedSessionMemory,
    *,
    summary_text: str,
    summarized_count: int,
    provider_generated: bool,
    latency_ms: int,
    raw_tokens_before: int,
    max_summary_chars: int = 1600,
) -> ConversationSummaryRecord:
    """Store sanitized incremental summary and track accurate estimated savings."""
    cleaned = sanitize_summary_text(summary_text, max_chars=max_summary_chars)
    toks = estimate_text_tokens(cleaned)
    prev_version = session.summary.summary_version if session.summary else 0
    prev_count = session.summary.summarized_message_count if session.summary else 0

    record = ConversationSummaryRecord(
        text=cleaned,
        summarized_message_count=prev_count + summarized_count,
        token_estimate=toks,
        summary_version=prev_version + 1,
        last_updated_epoch=int(time.time()),
        provider_generated=provider_generated,
    )
    session.summary = record
    session.summarization_count += 1
    session.last_summarization_latency_ms = max(1, latency_ms)
    saved = max(0, raw_tokens_before - toks)
    session.estimated_tokens_saved += saved
    session.memory_version += 1
    return record
