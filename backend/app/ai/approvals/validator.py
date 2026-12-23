"""Deterministic approval fingerprinting, transition matrix & version validation."""

import hashlib
import json
from typing import Any

from app.ai.approvals.exceptions import (
    ApprovalConflictError,
    ApprovalInvalidatedError,
    ApprovalValidationError,
)
from app.ai.approvals.schemas import ApprovalLifecycleStatus, ApprovalRequest

# Strict directed state transition matrix (Section 7)
ALLOWED_TRANSITIONS: dict[ApprovalLifecycleStatus, frozenset[ApprovalLifecycleStatus]] = {
    ApprovalLifecycleStatus.CREATED: frozenset(
        {
            ApprovalLifecycleStatus.PENDING,
            ApprovalLifecycleStatus.CANCELLED,
            ApprovalLifecycleStatus.INVALIDATED,
        }
    ),
    ApprovalLifecycleStatus.PENDING: frozenset(
        {
            ApprovalLifecycleStatus.APPROVED,
            ApprovalLifecycleStatus.REJECTED,
            ApprovalLifecycleStatus.REVISION_REQUESTED,
            ApprovalLifecycleStatus.EXPIRED,
            ApprovalLifecycleStatus.CANCELLED,
            ApprovalLifecycleStatus.INVALIDATED,
        }
    ),
    ApprovalLifecycleStatus.APPROVED: frozenset(
        {
            ApprovalLifecycleStatus.EXECUTING,
            ApprovalLifecycleStatus.EXPIRED,
            ApprovalLifecycleStatus.INVALIDATED,
            ApprovalLifecycleStatus.CANCELLED,
        }
    ),
    ApprovalLifecycleStatus.EXECUTING: frozenset(
        {
            ApprovalLifecycleStatus.EXECUTED,
            ApprovalLifecycleStatus.EXECUTION_FAILED,
        }
    ),
    ApprovalLifecycleStatus.REJECTED: frozenset(),
    ApprovalLifecycleStatus.REVISION_REQUESTED: frozenset(),
    ApprovalLifecycleStatus.EXPIRED: frozenset(),
    ApprovalLifecycleStatus.CANCELLED: frozenset(),
    ApprovalLifecycleStatus.INVALIDATED: frozenset(),
    ApprovalLifecycleStatus.EXECUTED: frozenset(),
    ApprovalLifecycleStatus.EXECUTION_FAILED: frozenset(),
}

TERMINAL_OR_BLOCKED_STATUSES: frozenset[ApprovalLifecycleStatus] = frozenset(
    {
        ApprovalLifecycleStatus.REJECTED,
        ApprovalLifecycleStatus.REVISION_REQUESTED,
        ApprovalLifecycleStatus.EXPIRED,
        ApprovalLifecycleStatus.CANCELLED,
        ApprovalLifecycleStatus.INVALIDATED,
        ApprovalLifecycleStatus.EXECUTED,
        ApprovalLifecycleStatus.EXECUTION_FAILED,
    }
)


def compute_action_fingerprint(
    *,
    action_id: str,
    action_type: str,
    validated_parameters: dict[str, Any],
    plan_id: str,
    plan_version: int,
    incident_version: int,
    workflow: str,
) -> str:
    """Compute a deterministic SHA-256 fingerprint binding approval to exact action facts."""
    canonical = json.dumps(
        {
            "action_id": action_id,
            "action_type": action_type.upper(),
            "parameters": validated_parameters,
            "plan_id": plan_id,
            "plan_version": plan_version,
            "incident_version": incident_version,
            "workflow": workflow,
        },
        sort_keys=True,
        separators=(",", ":"),
        default=str,
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:32]


def validate_transition(
    current: ApprovalLifecycleStatus,
    target: ApprovalLifecycleStatus,
) -> None:
    """Enforce deterministic lifecycle transitions; reject invalid jumps."""
    allowed = ALLOWED_TRANSITIONS.get(current, frozenset())
    if target not in allowed:
        raise ApprovalConflictError(
            f"Cannot transition approval from '{current.value}' to '{target.value}'."
        )


def validate_version_and_fingerprint(
    req: ApprovalRequest,
    *,
    expected_version: int | None = None,
    expected_fingerprint: str | None = None,
) -> None:
    """Reject stale approvals when client version or action fingerprint diverges."""
    if expected_version is not None and req.version != expected_version:
        raise ApprovalConflictError(
            f"Approval version mismatch (expected {expected_version}, current {req.version})."
        )
    if expected_fingerprint is not None and req.action_fingerprint != expected_fingerprint:
        raise ApprovalInvalidatedError(
            "Action fingerprint mismatch: underlying parameters or plan version changed."
        )


def validate_reason_if_required(
    reason: str | None,
    *,
    required: bool,
    label: str,
) -> str:
    """Ensure rejection and revision decisions always carry meaningful reviewer feedback."""
    cleaned = (reason or "").strip()
    if required and len(cleaned) < 3:
        raise ApprovalValidationError(f"{label} reason must be at least 3 characters.")
    return cleaned
