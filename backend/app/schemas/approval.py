"""Pydantic V2 API request/response contracts for Approval & Escalation endpoints."""

from typing import Any

from pydantic import BaseModel, Field

from app.ai.approvals.schemas import (
    ApprovalAuditEvent,
    ApprovalLifecycleStatus,
    ApprovalNotification,
    ApprovalPermission,
    ApprovalPriority,
    ApprovalRequest,
    EscalationRecord,
    ExecutionStatus,
    ReviewerRole,
)


class DevReviewerSessionRequest(BaseModel):
    """Development-only request to mint a short-lived server-signed reviewer token."""

    reviewer_id: str = Field(default="rev_dev_01", min_length=3, max_length=64)
    display_name: str = Field(default="Dev Fleet Dispatcher", min_length=2, max_length=80)
    role: ReviewerRole = ReviewerRole.DISPATCHER


class DevReviewerSessionResponse(BaseModel):
    """Issued development-only reviewer credential (disabled in production)."""

    token: str
    reviewer_id: str
    display_name: str
    role: ReviewerRole
    permissions: list[ApprovalPermission]
    expires_at_epoch: int
    warning: str = "Development-only reviewer session token. Disabled automatically in production."


class ApprovalApproveRequest(BaseModel):
    """Reviewer approval payload bound strictly to expected version & fingerprint."""

    comment: str | None = Field(default=None, max_length=500)
    expected_version: int | None = Field(default=None, ge=1)
    expected_fingerprint: str | None = Field(default=None, min_length=8, max_length=128)
    simulate_execution_failure: bool = False


class ApprovalRejectRequest(BaseModel):
    """Reviewer rejection payload requiring an explicit operational reason."""

    reason: str = Field(..., min_length=3, max_length=500)
    expected_version: int | None = Field(default=None, ge=1)


class ApprovalRevisionRequest(BaseModel):
    """Reviewer revision feedback payload invalidating previous approval request."""

    feedback: str = Field(..., min_length=3, max_length=500)
    expected_version: int | None = Field(default=None, ge=1)


class ApprovalCancelRequest(BaseModel):
    """Optional reason when cancelling a pending approval request."""

    reason: str = Field(default="Cancelled by authorized operator.", max_length=300)


class ApprovalEscalateRequest(BaseModel):
    """Explicit escalation request payload."""

    reason: str = Field(..., min_length=3, max_length=400)
    target_role: ReviewerRole | None = None


class ApprovalListResponse(BaseModel):
    """Paginated list of approval requests."""

    items: list[ApprovalRequest]
    total: int
    limit: int
    offset: int
    simulation: bool = True


class ApprovalDecisionResponse(BaseModel):
    """Response returned after APPROVE, REJECT, REQUEST_REVISION, or CANCEL."""

    approval: ApprovalRequest
    resumed_workflow: bool = False
    execution_status: ExecutionStatus = ExecutionStatus.NOT_STARTED
    voice_message: str
    voice_language: str = "en-IN"
    simulation: bool = True
    disclaimer: str = (
        "Simulation mode only: no real recovery vehicle, assignment, or customer notification "
        "was executed."
    )


class ApprovalTimelineResponse(BaseModel):
    """Audit events, escalations, and notifications tied to an approval request."""

    approval_id: str
    events: list[ApprovalAuditEvent]
    escalations: list[EscalationRecord]
    notifications: list[ApprovalNotification]
    in_memory_warning: str = (
        "Temporary in-memory audit log for development only. Not immutable production storage."
    )


class ApprovalStatisticsResponse(BaseModel):
    """Aggregate counts derived from the in-memory approval repository."""

    total: int
    pending: int
    approved: int
    rejected: int
    revision_requested: int
    expired: int
    cancelled: int
    invalidated: int
    executing: int
    executed: int
    execution_failed: int
    escalated: int
    by_status: dict[ApprovalLifecycleStatus, int]
    by_priority: dict[ApprovalPriority, int]
    simulation: bool = True
    notifications_count: int = 0
    audit_events_count: int = 0


class PublicApprovalPreviewResponse(BaseModel):
    """Read-only fictional approval explanation for public visitors."""

    preview_only: bool = True
    can_approve: bool = False
    title: str
    explanation: str
    required_role: str
    sample_status: str = "PENDING"
    extra: dict[str, Any] = Field(default_factory=dict)
