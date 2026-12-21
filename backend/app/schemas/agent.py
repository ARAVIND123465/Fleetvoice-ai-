"""Validated Pydantic V2 request/response contracts for LangGraph Agent orchestration."""

from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field

from app.schemas.language import MultilingualMetadata


class AgentIntent(StrEnum):
    """Strictly enumerated logistics user intents validated on every classification turn."""

    VEHICLE_BREAKDOWN = "VEHICLE_BREAKDOWN"
    SHIPMENT_TRACKING = "SHIPMENT_TRACKING"
    DELIVERY_DELAY = "DELIVERY_DELAY"
    WAREHOUSE_WAITING = "WAREHOUSE_WAITING"
    DRIVER_CHECK_IN = "DRIVER_CHECK_IN"
    GENERAL_LOGISTICS_QUERY = "GENERAL_LOGISTICS_QUERY"
    LANGUAGE_CHANGE = "LANGUAGE_CHANGE"
    HUMAN_SUPPORT_REQUEST = "HUMAN_SUPPORT_REQUEST"
    UNKNOWN = "UNKNOWN"


class WorkflowType(StrEnum):
    """Modular workflow branches routed deterministically by intent registry."""

    BREAKDOWN = "breakdown"
    SHIPMENT_TRACKING = "shipment_tracking"
    DELIVERY_DELAY = "delivery_delay"
    WAREHOUSE_WAITING = "warehouse_waiting"
    DRIVER_CHECKIN = "driver_checkin"
    GENERAL_ASSISTANT = "general_assistant"


class WorkflowStatus(StrEnum):
    """Trusted server-side execution status along workflow completion."""

    INITIALIZED = "initialized"
    VALIDATING = "validating"
    SAFETY_BLOCKED = "safety_blocked"
    COLLECTING_INFO = "collecting_info"
    AWAITING_APPROVAL = "awaiting_approval"
    COMPLETED = "completed"
    ERROR = "error"


class SafetyStatus(StrEnum):
    """Trusted policy safety assessment for current turn."""

    PENDING = "pending"
    SAFE = "safe"
    CAUTION = "caution"
    BLOCKED = "blocked"


class ApprovalStatus(StrEnum):
    """Trusted human-in-the-loop approval status (never authored by LLM output)."""

    NOT_REQUIRED = "not_required"
    AWAITING_HUMAN_APPROVAL = "awaiting_human_approval"
    REJECTED_BY_POLICY = "rejected_by_policy"


class ActionType(StrEnum):
    """Strict allowlist of future operational actions planned by workflows."""

    LOOKUP_SHIPMENT = "LOOKUP_SHIPMENT"
    CREATE_INCIDENT = "CREATE_INCIDENT"
    REQUEST_RECOVERY = "REQUEST_RECOVERY"
    REQUEST_REPLACEMENT_VEHICLE = "REQUEST_REPLACEMENT_VEHICLE"
    UPDATE_ETA = "UPDATE_ETA"
    NOTIFY_DISPATCHER = "NOTIFY_DISPATCHER"
    NOTIFY_CUSTOMER = "NOTIFY_CUSTOMER"
    ESCALATE_TO_HUMAN = "ESCALATE_TO_HUMAN"


class ProposedAction(BaseModel):
    """Validated proposed action shaped strictly by application policies."""

    action_id: str = Field(..., min_length=3, max_length=64)
    action_type: ActionType
    description: str = Field(..., min_length=4, max_length=300)
    parameters: dict[str, Any] = Field(default_factory=dict)
    required_permission: str = Field(..., min_length=2, max_length=100)
    requires_approval: bool = True
    status: Literal["proposed", "awaiting_approval", "blocked"] = "awaiting_approval"


class ExtractedEntities(BaseModel):
    """Structured logistics entities extracted faithfully without hallucination."""

    shipment_id: str | None = Field(default=None, max_length=64)
    vehicle_id: str | None = Field(default=None, max_length=64)
    driver_name: str | None = Field(default=None, max_length=80)
    location: str | None = Field(default=None, max_length=140)
    warehouse_name: str | None = Field(default=None, max_length=120)
    destination: str | None = Field(default=None, max_length=120)
    delay_duration: str | None = Field(default=None, max_length=80)
    incident_description: str | None = Field(default=None, max_length=400)
    breakdown_type: str | None = Field(default=None, max_length=100)
    safety_confirmed: bool | None = None


class AgentRunRequest(BaseModel):
    """Protected development request contract for invoking the LangGraph orchestrator."""

    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str | None = Field(default=None, max_length=128)
    language: str = Field(default="en-IN", max_length=32)
    language_mode: Literal["auto", "manual"] | None = None


class AgentRunResponse(BaseModel):
    """Sanitized public/API response hiding internal prompts & hidden reasoning."""

    run_id: str
    session_id: str
    intent: AgentIntent
    workflow: WorkflowType
    workflow_status: WorkflowStatus
    response: str
    language: str
    missing_information: list[str] = Field(default_factory=list)
    sanitized_proposed_actions: list[ProposedAction] = Field(default_factory=list)
    approval_required: bool
    approval_status: ApprovalStatus = ApprovalStatus.NOT_REQUIRED
    safety_status: SafetyStatus = SafetyStatus.SAFE
    latency_ms: int
    multilingual: MultilingualMetadata | None = None
    disclaimer: str = (
        "Planning mode only: no real dispatches, notifications, or live database updates "
        "were executed."
    )


class AgentRunSummaryResponse(BaseModel):
    """Sanitized inspection snapshot for GET /api/v1/ai/agents/runs/{run_id}."""

    run_id: str
    session_id: str
    intent: AgentIntent
    workflow: WorkflowType
    workflow_status: WorkflowStatus
    approval_required: bool
    approval_status: ApprovalStatus
    safety_status: SafetyStatus
    missing_information: list[str] = Field(default_factory=list)
    sanitized_proposed_actions: list[ProposedAction] = Field(default_factory=list)
    language: str
    step_count: int
    latency_ms: int
    created_at_epoch: int
    error_code: str | None = None


class AgentCapabilitiesResponse(BaseModel):
    """Sanitized LangGraph capability & configuration snapshot."""

    enabled: bool
    provider: Literal["langgraph"]
    tool_execution_enabled: bool
    require_approval: bool
    checkpoint_enabled: bool
    max_graph_steps: int
    timeout_seconds: int
    max_concurrent_runs: int
    supported_intents: list[AgentIntent]
    supported_workflows: list[WorkflowType]
    supported_action_types: list[ActionType]
    supported_languages: list[str]


class AgentSessionResetResponse(BaseModel):
    """Confirmation of temporary session and checkpoint cleanup."""

    session_id: str
    cleared: bool
    message: str


class AgentSanitizedVoiceMetadata(BaseModel):
    """Sanitized operational metadata optionally surfaced on internal voice routes."""

    run_id: str
    intent: AgentIntent
    workflow: WorkflowType
    workflow_status: WorkflowStatus
    missing_information: list[str] = Field(default_factory=list)
    sanitized_proposed_actions: list[ProposedAction] = Field(default_factory=list)
    approval_required: bool
    approval_status: ApprovalStatus
    safety_status: SafetyStatus
