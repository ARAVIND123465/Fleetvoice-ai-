"""Fail-closed pre-execution guard verifying every invariant before simulated execution."""

import time

from app.ai.approvals.exceptions import ApprovalExecutionBlockedError
from app.ai.approvals.permissions import has_permission
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalRequest,
    ReviewerPrincipal,
)
from app.ai.approvals.validator import compute_action_fingerprint

ALLOWED_SIMULATION_ACTIONS: frozenset[str] = frozenset(
    {
        "CREATE_INCIDENT",
        "REQUEST_RECOVERY",
        "REQUEST_REPLACEMENT_VEHICLE",
        "COORDINATE_CARGO_TRANSFER",
        "UPDATE_ETA",
        "NOTIFY_DISPATCHER",
        "NOTIFY_CUSTOMER",
        "APPROVE_EXPENDITURE",
        "ESCALATE_TO_HUMAN",
        "RESOLVE_INCIDENT",
    }
)


def verify_execution_guard(
    *,
    req: ApprovalRequest,
    reviewer: ReviewerPrincipal,
    execution_mode: str,
    external_execution_enabled: bool,
    executed_idempotency_keys: set[str],
    now_epoch: int | None = None,
) -> None:
    """Fail closed if ANY pre-execution invariant fails. Never bypassed by LLM output."""
    if external_execution_enabled or execution_mode != "simulation":
        raise ApprovalExecutionBlockedError(
            "External operational execution is permanently disabled in this environment."
        )

    if req.status != ApprovalLifecycleStatus.APPROVED:
        raise ApprovalExecutionBlockedError(
            f"Approval '{req.approval_id}' is '{req.status.value}', not APPROVED."
        )

    if not has_permission(reviewer, req.required_permission):
        raise ApprovalExecutionBlockedError(
            f"Reviewer '{reviewer.reviewer_id}' lacks '{req.required_permission.value}'."
        )

    now = now_epoch if now_epoch is not None else int(time.time())
    if now >= req.expires_at_epoch:
        raise ApprovalExecutionBlockedError(
            f"Approval '{req.approval_id}' has expired and cannot execute."
        )

    expected_fp = compute_action_fingerprint(
        action_id=req.action_id,
        action_type=req.action_type,
        validated_parameters=req.validated_parameters,
        plan_id=req.plan_id,
        plan_version=req.plan_version,
        incident_version=req.incident_version,
        workflow=req.workflow,
    )
    if expected_fp != req.action_fingerprint:
        raise ApprovalExecutionBlockedError(
            "Action fingerprint verification failed; parameters may have been altered."
        )

    if req.action_type.upper() not in ALLOWED_SIMULATION_ACTIONS:
        raise ApprovalExecutionBlockedError(
            f"Action type '{req.action_type}' is not on the simulated execution allowlist."
        )

    if req.idempotency_key in executed_idempotency_keys:
        raise ApprovalExecutionBlockedError(
            f"Duplicate execution blocked for idempotency key '{req.idempotency_key}'."
        )

    # Breakdown recovery dispatch requires driver-reported safety confirmation
    if req.action_type.upper() == "COORDINATE_CARGO_TRANSFER" and not req.safety_confirmed:
        raise ApprovalExecutionBlockedError(
            "Cargo transfer coordination requires driver-reported safety confirmation first."
        )
