"""Domain models and enums for FleetVoice AI Human-in-the-Loop Approval & Escalation."""

from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field


class ApprovalLifecycleStatus(StrEnum):
    """Explicit server-controlled approval lifecycle states."""

    CREATED = "CREATED"
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    REVISION_REQUESTED = "REVISION_REQUESTED"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"
    INVALIDATED = "INVALIDATED"
    EXECUTING = "EXECUTING"
    EXECUTED = "EXECUTED"
    EXECUTION_FAILED = "EXECUTION_FAILED"


class ApprovalDecisionType(StrEnum):
    """Supported reviewer decisions."""

    APPROVE = "APPROVE"
    REJECT = "REJECT"
    REQUEST_REVISION = "REQUEST_REVISION"


class ApprovalPriority(StrEnum):
    """Operational priority levels for approval triage and escalation."""

    EMERGENCY = "emergency"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class EscalationStatus(StrEnum):
    """Escalation tracking status on an approval request."""

    NONE = "none"
    ESCALATED = "escalated"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"


class ExecutionStatus(StrEnum):
    """Execution outcome status strictly distinct from approval status."""

    NOT_STARTED = "not_started"
    EXECUTING = "executing"
    EXECUTED_SIMULATION = "executed_simulation"
    EXECUTION_FAILED = "execution_failed"
    BLOCKED = "blocked"


class ReviewerRole(StrEnum):
    """Enterprise reviewer role hierarchy designed for future RBAC integration."""

    ORGANIZATION_OWNER = "organization_owner"
    ORGANIZATION_ADMIN = "organization_admin"
    FLEET_OPERATIONS_MANAGER = "fleet_operations_manager"
    DISPATCHER = "dispatcher"
    INCIDENT_MANAGER = "incident_manager"
    FINANCE_APPROVER = "finance_approver"
    SECURITY_REVIEWER = "security_reviewer"
    PLATFORM_SUPER_ADMIN = "platform_super_admin"


class ApprovalPermission(StrEnum):
    """Granular approval permissions checked explicitly on every backend operation."""

    READ = "approvals.read"
    REVIEW = "approvals.review"
    APPROVE_RECOVERY = "approvals.approve_recovery"
    APPROVE_VEHICLE_ASSIGNMENT = "approvals.approve_vehicle_assignment"
    APPROVE_ETA_UPDATE = "approvals.approve_eta_update"
    APPROVE_COMMUNICATION = "approvals.approve_communication"
    APPROVE_EXPENDITURE = "approvals.approve_expenditure"
    APPROVE_INCIDENT_RESOLUTION = "approvals.approve_incident_resolution"
    ESCALATE = "approvals.escalate"


class ReviewerPrincipal(BaseModel):
    """Server-verified development reviewer identity (never trusted from client role headers)."""

    reviewer_id: str
    display_name: str
    role: ReviewerRole
    permissions: list[ApprovalPermission]
    scope: Literal["internal_dev"] = "internal_dev"
    issued_at_epoch: int
    expires_at_epoch: int


class ApprovalRequest(BaseModel):
    """Validated server-controlled ApprovalRequest schema (Section 6)."""

    approval_id: str
    session_id: str
    thread_id: str
    agent_run_id: str
    incident_id: str | None = None
    action_id: str
    plan_id: str
    plan_version: int = 1
    incident_version: int = 1
    action_type: str
    action_description: str
    validated_parameters: dict[str, Any] = Field(default_factory=dict)
    action_fingerprint: str
    idempotency_key: str
    expected_impact: str
    estimated_cost: float | None = None
    required_permission: ApprovalPermission
    required_approver_role: ReviewerRole
    priority: ApprovalPriority = ApprovalPriority.MEDIUM
    status: ApprovalLifecycleStatus = ApprovalLifecycleStatus.PENDING
    requested_by: str = "fleetvoice_agent"
    created_at: str
    created_at_epoch: int
    expires_at: str
    expires_at_epoch: int
    escalation_status: EscalationStatus = EscalationStatus.NONE
    decision: ApprovalDecisionType | None = None
    decision_id: str | None = None
    decision_reason: str | None = None
    reviewed_by: str | None = None
    reviewed_by_role: ReviewerRole | None = None
    reviewed_at: str | None = None
    execution_id: str | None = None
    execution_status: ExecutionStatus = ExecutionStatus.NOT_STARTED
    execution_result: dict[str, Any] | None = None
    workflow: str = "breakdown"
    language: str = "en-IN"
    safety_confirmed: bool = False
    simulation: bool = True
    version: int = 1


class EscalationRecord(BaseModel):
    """Structured escalation record (never auto-authorizes original action)."""

    escalation_id: str
    incident_id: str | None = None
    approval_id: str | None = None
    reason: str
    priority: ApprovalPriority
    target_role: ReviewerRole
    created_at: str
    status: Literal["open", "acknowledged", "resolved"] = "open"
    simulation: bool = True


class ApprovalNotification(BaseModel):
    """Internal simulated notification record (never sends real email/SMS/WhatsApp)."""

    notification_id: str
    event_type: str
    approval_id: str | None = None
    escalation_id: str | None = None
    title: str
    message: str
    priority: ApprovalPriority = ApprovalPriority.MEDIUM
    created_at: str
    read: bool = False
    simulation: bool = True


class ApprovalAuditEvent(BaseModel):
    """Sanitized temporary in-memory audit event (not immutable production audit storage)."""

    event_id: str
    event_type: str
    actor_reference: str
    timestamp: str
    approval_id: str | None = None
    action_id: str | None = None
    previous_status: str | None = None
    updated_status: str | None = None
    correlation_id: str
    summary: str
    simulation: bool = True


class SimulatedExecutionResult(BaseModel):
    """Result from a controlled simulated execution adapter."""

    execution_id: str
    approval_id: str
    action_type: str
    status: ExecutionStatus
    message: str
    simulated_reference_id: str
    external_operation_executed: bool = False
    details: dict[str, Any] = Field(default_factory=dict)
    executed_at: str
    simulation: bool = True


class ApprovalPolicyDecision(BaseModel):
    """Deterministic output of the ApprovalPolicyEngine."""

    requires_approval: bool
    required_permission: ApprovalPermission
    required_approver_role: ReviewerRole
    priority: ApprovalPriority
    expected_impact: str
    reason: str
    is_read_only: bool = False
