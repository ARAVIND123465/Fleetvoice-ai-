"""Deterministic Approval Policy Engine (never overridden by LLM-generated flags)."""

from app.ai.approvals.schemas import (
    ApprovalPermission,
    ApprovalPolicyDecision,
    ApprovalPriority,
    ReviewerRole,
)

# Read-only operations allowed without human approval when authorized
READ_ONLY_ACTIONS: frozenset[str] = frozenset(
    {
        "LOOKUP_SHIPMENT",
        "LOOKUP_VEHICLE",
        "LOOKUP_TRIP",
        "LOOKUP_RECOVERY_OPTIONS",
        "CALCULATE_ETA",
    }
)

# High-impact actions that ALWAYS require human approval
ACTION_POLICY_MATRIX: dict[str, tuple[ApprovalPermission, ReviewerRole, str]] = {
    "CREATE_INCIDENT": (
        ApprovalPermission.APPROVE_RECOVERY,
        ReviewerRole.INCIDENT_MANAGER,
        "Registers an incident record affecting fleet operations tracking.",
    ),
    "REQUEST_RECOVERY": (
        ApprovalPermission.APPROVE_RECOVERY,
        ReviewerRole.DISPATCHER,
        "Requests roadside recovery service dispatch (simulated only).",
    ),
    "REQUEST_REPLACEMENT_VEHICLE": (
        ApprovalPermission.APPROVE_VEHICLE_ASSIGNMENT,
        ReviewerRole.FLEET_OPERATIONS_MANAGER,
        "Assigns a replacement vehicle to an active shipment or route (simulated only).",
    ),
    "COORDINATE_CARGO_TRANSFER": (
        ApprovalPermission.APPROVE_VEHICLE_ASSIGNMENT,
        ReviewerRole.FLEET_OPERATIONS_MANAGER,
        "Coordinates cargo transfer between vehicles requiring safety confirmation.",
    ),
    "UPDATE_ETA": (
        ApprovalPermission.APPROVE_ETA_UPDATE,
        ReviewerRole.DISPATCHER,
        "Updates customer-visible delivery ETA commitment (simulated only).",
    ),
    "NOTIFY_DISPATCHER": (
        ApprovalPermission.APPROVE_COMMUNICATION,
        ReviewerRole.DISPATCHER,
        "Publishes an internal dispatcher notification (simulated only).",
    ),
    "NOTIFY_CUSTOMER": (
        ApprovalPermission.APPROVE_COMMUNICATION,
        ReviewerRole.DISPATCHER,
        "Sends external customer delivery disruption communication (simulated only).",
    ),
    "APPROVE_EXPENDITURE": (
        ApprovalPermission.APPROVE_EXPENDITURE,
        ReviewerRole.FINANCE_APPROVER,
        "Authorizes operational expenditure above zero budget.",
    ),
    "ESCALATE_TO_HUMAN": (
        ApprovalPermission.ESCALATE,
        ReviewerRole.INCIDENT_MANAGER,
        "Escalates unresolved incident or operational exception to human management.",
    ),
    "RESOLVE_INCIDENT": (
        ApprovalPermission.APPROVE_INCIDENT_RESOLUTION,
        ReviewerRole.INCIDENT_MANAGER,
        "Marks an incident resolved after verifying simulated completion evidence.",
    ),
}


def evaluate_action_policy(
    *,
    action_type: str,
    estimated_cost: float | None = None,
    incident_priority: ApprovalPriority = ApprovalPriority.MEDIUM,
    execution_mode: str = "simulation",
) -> ApprovalPolicyDecision:
    """Deterministically evaluate whether an action requires human approval."""
    normalized = action_type.strip().upper()

    if normalized in READ_ONLY_ACTIONS:
        return ApprovalPolicyDecision(
            requires_approval=False,
            required_permission=ApprovalPermission.READ,
            required_approver_role=ReviewerRole.DISPATCHER,
            priority=incident_priority,
            expected_impact="Read-only lookup; does not mutate operational state.",
            reason="Read-only action is authorized without human approval.",
            is_read_only=True,
        )

    # Financial impact always escalates to Finance Approver permission
    if estimated_cost is not None and estimated_cost > 0 and normalized == "APPROVE_EXPENDITURE":
        return ApprovalPolicyDecision(
            requires_approval=True,
            required_permission=ApprovalPermission.APPROVE_EXPENDITURE,
            required_approver_role=ReviewerRole.FINANCE_APPROVER,
            priority=(ApprovalPriority.HIGH if estimated_cost >= 10000 else incident_priority),
            expected_impact=(
                f"Authorizes estimated operational expenditure of {estimated_cost:.2f} "
                f"({execution_mode} mode)."
            ),
            reason="Operational expenditure requires Finance Approver authorization.",
        )

    if normalized in ACTION_POLICY_MATRIX:
        perm, role, impact = ACTION_POLICY_MATRIX[normalized]
        effective_priority = incident_priority
        if normalized in {"REQUEST_RECOVERY", "CREATE_INCIDENT"} and incident_priority in {
            ApprovalPriority.LOW,
            ApprovalPriority.MEDIUM,
        }:
            effective_priority = ApprovalPriority.HIGH
        return ApprovalPolicyDecision(
            requires_approval=True,
            required_permission=perm,
            required_approver_role=role,
            priority=effective_priority,
            expected_impact=impact,
            reason=f"Action '{normalized}' requires explicit human approval under policy.",
        )

    # Fail closed: unknown action types ALWAYS require human review
    return ApprovalPolicyDecision(
        requires_approval=True,
        required_permission=ApprovalPermission.REVIEW,
        required_approver_role=ReviewerRole.ORGANIZATION_ADMIN,
        priority=ApprovalPriority.HIGH,
        expected_impact=f"Unclassified action '{normalized}' paused for safety review.",
        reason="Unknown action type fails closed to mandatory human approval.",
    )
