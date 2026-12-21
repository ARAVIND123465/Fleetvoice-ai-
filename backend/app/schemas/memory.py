"""Sanitized Pydantic V2 API schemas for Memory inspection, statistics, and reset."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class SanitizedMemoryMessage(BaseModel):
    """Sanitized turn message exposed cleanly over internal inspection API."""

    message_id: str
    turn_id: str | None = None
    role: Literal["user", "assistant"]
    content: str
    language: str
    timestamp_epoch: int
    delivery_status: Literal[
        "generated",
        "delivered_text",
        "delivered_audio",
        "partial_interrupted",
        "cancelled",
        "superseded",
    ]


class SanitizedMemoryEntity(BaseModel):
    """Sanitized entity record preserving verbatim logistics identifiers."""

    entity_type: str
    value: Any
    original_text: str
    source_message_id: str | None = None
    confirmation_status: Literal["confirmed", "unconfirmed", "corrected"]
    last_updated_epoch: int


class MemoryInspectionResponse(BaseModel):
    """Authorized, sanitized snapshot returned by GET /api/v1/ai/sessions/{session_id}/memory."""

    session_id: str
    thread_id: str | None = None
    created_at_epoch: int
    last_activity_epoch: int
    expires_at_epoch: int
    recent_messages: list[SanitizedMemoryMessage] = Field(default_factory=list)
    summary_available: bool = False
    summary_text: str | None = None
    confirmed_entities: dict[str, SanitizedMemoryEntity] = Field(default_factory=dict)
    unconfirmed_entities: dict[str, SanitizedMemoryEntity] = Field(default_factory=dict)
    current_objective: str | None = None
    active_workflow: str | None = None
    workflow_status: str | None = None
    missing_information: list[str] = Field(default_factory=list)
    pending_proposed_actions: list[dict[str, Any]] = Field(default_factory=list)
    language_preference: str = "en-IN"
    language_mode: Literal["auto", "manual"] = "manual"
    context_token_estimate: int = 0
    token_count_source: Literal["measured", "estimated"] = "estimated"
    memory_version: int = 1


class MemoryStatsResponse(BaseModel):
    """Lightweight operational telemetry returned by GET .../memory/stats."""

    session_id: str
    recent_message_count: int
    confirmed_entity_count: int
    unconfirmed_entity_count: int
    estimated_context_tokens: int
    token_count_source: Literal["measured", "estimated"]
    actual_provider_tokens_total: int = 0
    summary_available: bool
    summarization_count: int
    last_summarization_latency_ms: int | None = None
    estimated_tokens_saved: int = 0
    last_context_build_latency_ms: int | None = None
    active_workflow: str | None = None
    workflow_status: str | None = None
    language_preference: str = "en-IN"
    expires_at_epoch: int
    active_sessions_total: int
    cleanup_eviction_count: int
    persistence_enabled: bool = False


class MemoryResetResponse(BaseModel):
    """Confirmation returned by DELETE /api/v1/ai/sessions/{session_id}/memory."""

    session_id: str
    cleared: bool
    message: str
