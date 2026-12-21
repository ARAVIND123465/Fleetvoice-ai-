"""Unified Pydantic V2 and TypedDict schemas across all memory categories."""

from typing import Any, Literal, TypedDict

from pydantic import BaseModel, Field

from app.ai.memory.base import DeliveryStatus, MemoryScope


class MemoryMessageRecord(BaseModel):
    """Chronological conversation message with delivery state & deduplication keys."""

    message_id: str
    turn_id: str | None = None
    role: Literal["user", "assistant"]
    content: str
    language: str = "en-IN"
    timestamp_epoch: int
    delivery_status: DeliveryStatus = "generated"
    dedup_key: str | None = None


class MemoryEntityRecord(BaseModel):
    """Structured logistics entity distinguishing confirmed facts vs unconfirmed guesses."""

    entity_type: str
    value: Any
    original_text: str
    source_message_id: str | None = None
    confirmation_status: Literal["confirmed", "unconfirmed", "corrected"] = "confirmed"
    last_updated_epoch: int


class EntityCorrectionRecord(BaseModel):
    """Bounded audit entry when a user explicitly corrects a previously stored identifier."""

    entity_type: str
    previous_value: Any
    new_value: Any
    reason: str = "user_correction"
    timestamp_epoch: int


class ConversationSummaryRecord(BaseModel):
    """Bounded incremental conversation summary stored as untrusted context."""

    text: str
    summarized_message_count: int = 0
    token_estimate: int = 0
    summary_version: int = 1
    last_updated_epoch: int = 0
    provider_generated: bool = False


class WorkingMemoryState(BaseModel):
    """Current active objective, verified operational facts & open workflow slots."""

    active_intent: str | None = None
    current_objective: str | None = None
    active_workflow: str | None = None
    workflow_status: str = "initialized"
    reported_location: str | None = None
    vehicle_id: str | None = None
    shipment_id: str | None = None
    safety_confirmed: bool | None = None
    reported_problem: str | None = None
    missing_information: list[str] = Field(default_factory=list)
    pending_proposed_actions: list[dict[str, Any]] = Field(default_factory=list)
    last_updated_epoch: int = 0


class WorkflowMemorySnapshot(BaseModel):
    """Preserved snapshot enabling explicit workflow switching & safe resumption."""

    workflow_name: str
    intent: str
    objective: str | None = None
    status: str = "collecting_info"
    collected_information: dict[str, Any] = Field(default_factory=dict)
    missing_information: list[str] = Field(default_factory=list)
    last_updated_epoch: int = 0


class UnifiedSessionMemory(BaseModel):
    """Authoritative in-process session state combining short-term, working, entity & summary."""

    session_id: str
    scope: MemoryScope = "internal"
    thread_id: str | None = None
    created_at_epoch: int
    last_activity_epoch: int
    expires_at_epoch: int
    last_accessed_monotonic: float

    recent_messages: list[MemoryMessageRecord] = Field(default_factory=list)
    summary: ConversationSummaryRecord | None = None
    confirmed_entities: dict[str, MemoryEntityRecord] = Field(default_factory=dict)
    unconfirmed_entities: dict[str, MemoryEntityRecord] = Field(default_factory=dict)
    corrections: list[EntityCorrectionRecord] = Field(default_factory=list)

    working_memory: WorkingMemoryState = Field(default_factory=WorkingMemoryState)
    workflow_snapshots: dict[str, WorkflowMemorySnapshot] = Field(default_factory=dict)

    language_preference: str = "en-IN"
    language_mode: Literal["auto", "manual"] = "manual"
    detected_language: str | None = None

    context_token_estimate: int = 0
    token_count_source: Literal["measured", "estimated"] = "estimated"
    actual_provider_tokens_total: int = 0
    summarization_count: int = 0
    last_summarization_latency_ms: int | None = None
    estimated_tokens_saved: int = 0
    last_context_build_latency_ms: int | None = None
    memory_version: int = 1


class ContextPackageTypedDict(TypedDict):
    """Typed context payload delivered cleanly from ContextBuilder to Gemini/LangGraph."""

    trusted_system_instruction: str
    history_messages: list[dict[str, str]]
    current_user_message: str
    context_token_estimate: int
    token_count_source: Literal["measured", "estimated"]
    context_build_latency_ms: int
    summarized_in_turn: bool
    estimated_tokens_saved: int
