"""Pydantic V2 schemas for Conversations, Call Sessions, Transcripts, Summaries & Analytics."""

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID | None = None
    conversation_reference: str
    voice_agent_id: uuid.UUID | None = None
    agent_version_id: uuid.UUID | None = None
    driver_id: uuid.UUID | None = None
    customer_id: uuid.UUID | None = None
    shipment_id: uuid.UUID | None = None
    conversation_type: str
    conversation_channel: str
    execution_mode: str
    primary_language: str
    conversation_status: str
    started_at: datetime
    ended_at: datetime | None = None


class CallSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID | None = None
    conversation_id: uuid.UUID
    session_reference: str
    call_direction: str
    call_channel: str
    call_status: str
    connection_started_at: datetime
    connected_at: datetime | None = None
    ended_at: datetime | None = None
    duration_ms: int | None = None
    selected_language: str
    detected_language: str | None = None
    recording_enabled: bool
    transcript_storage_enabled: bool


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    call_session_id: uuid.UUID | None = None
    turn_id: str | None = None
    sequence_number: int
    message_role: str
    message_type: str
    content: str
    language_code: str
    delivery_status: str
    interrupted: bool
    occurred_at: datetime


class TranscriptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    call_session_id: uuid.UUID | None = None
    turn_id: str | None = None
    transcript_text: str
    language_code: str
    detected_language: str | None = None
    confidence: float | None = None
    stt_provider: str
    stt_model: str
    transcription_status: str


class StructuredSummaryPayload(BaseModel):
    """Strict validated structure preventing invented identifiers."""

    summary: str
    primary_intent: str = "UNKNOWN"
    reported_issue: str | None = None
    shipment_reference: str | None = None
    vehicle_reference: str | None = None
    reported_location: str | None = None
    reported_delay_minutes: int | None = None
    confirmed_information: list[str] = Field(default_factory=list)
    uncertain_information: list[str] = Field(default_factory=list)
    action_items: list[str] = Field(default_factory=list)
    escalation_required: bool = False
    resolution_status: Literal["RESOLVED", "PARTIALLY_RESOLVED", "UNRESOLVED", "PENDING", "UNKNOWN"] = "UNKNOWN"


class SummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    summary_version: int
    generation_status: str
    summary_text: str
    structured_payload: dict[str, Any]
    summary_language: str
    model_identifier: str | None = None
    generated_at: datetime


class OutcomeUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    outcome_type: str = Field(..., min_length=2, max_length=40)
    resolution_status: Literal["RESOLVED", "PARTIALLY_RESOLVED", "UNRESOLVED", "PENDING", "UNKNOWN"]
    outcome_description: str | None = Field(default=None, max_length=400)
    escalation_required: bool = False
    follow_up_required: bool = False


class CallOutcomeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    call_session_id: uuid.UUID | None = None
    outcome_type: str
    resolution_status: str
    classification_source: str
    escalation_required: bool
    follow_up_required: bool
    outcome_description: str | None = None
    updated_at: datetime


class CallMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    metric_name: str
    metric_value: float | None = None
    metric_unit: str
    provider: str | None = None
    model: str | None = None
    measured_at: datetime


class LatencySummary(BaseModel):
    sample_count: int
    average_ms: float | None = None
    median_ms: float | None = None
    p95_ms: float | None = None


class CallAnalyticsResponse(BaseModel):
    total_calls: int
    connected_calls: int
    completed_calls: int
    failed_calls: int
    disconnected_calls: int
    average_call_duration_ms: float | None = None
    ai_resolution_rate: float | None = None
    human_escalation_rate: float | None = None
    language_distribution: dict[str, int] = Field(default_factory=dict)
    outcome_distribution: dict[str, int] = Field(default_factory=dict)
    response_latency: LatencySummary
