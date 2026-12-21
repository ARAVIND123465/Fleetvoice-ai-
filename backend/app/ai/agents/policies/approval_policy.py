"""Human-in-the-loop approval policy foundation prepared for AI Task 12 interrupt/resume."""

from dataclasses import dataclass
from typing import Any

from app.schemas.agent import ActionType, ApprovalStatus, ProposedAction

# High-impact actions that ALWAYS require human operator confirmation
HIGH_IMPACT_APPROVAL_ACTIONS: frozenset[ActionType] = frozenset(
    {
        ActionType.CREATE_INCIDENT,
        ActionType.REQUEST_RECOVERY,
        ActionType.REQUEST_REPLACEMENT_VEHICLE,
        ActionType.UPDATE_ETA,
        ActionType.NOTIFY_CUSTOMER,
        ActionType.ESCALATE_TO_HUMAN,
    }
)


@dataclass(frozen=True)
class ApprovalGateEvaluation:
    """Trusted server-derived approval decision and AI Task 12 interrupt payload."""

    approval_required: bool
    approval_status: ApprovalStatus
    gated_actions: list[dict[str, Any]]
    interrupt_payload: dict[str, Any] | None = None


def evaluate_approval_gate(
    actions: list[dict[str, Any]],
    *,
    require_approval_flag: bool,
    run_id: str,
    session_id: str,
    workflow: str,
) -> ApprovalGateEvaluation:
    """Apply deterministic approval requirements while ignoring any LLM-generated flags."""
    if not actions:
        return ApprovalGateEvaluation(
            approval_required=False,
            approval_status=ApprovalStatus.NOT_REQUIRED,
            gated_actions=[],
            interrupt_payload=None,
        )

    needs_human_approval = False
    gated: list[dict[str, Any]] = []

    for raw in actions:
        parsed = ProposedAction.model_validate(raw)
        is_blocked = parsed.status == "blocked"
        must_approve = not is_blocked and (
            require_approval_flag or parsed.action_type in HIGH_IMPACT_APPROVAL_ACTIONS
        )

        if must_approve:
            needs_human_approval = True
            updated = parsed.model_copy(
                update={
                    "requires_approval": True,
                    "status": "awaiting_approval",
                }
            )
        elif is_blocked:
            updated = parsed.model_copy(
                update={
                    "requires_approval": True,
                    "status": "blocked",
                }
            )
        else:
            updated = parsed.model_copy(
                update={
                    "requires_approval": False,
                    "status": "proposed",
                }
            )
        gated.append(updated.model_dump())

    if needs_human_approval:
        interrupt_payload = {
            "type": "human_approval_required",
            "run_id": run_id,
            "session_id": session_id,
            "workflow": workflow,
            "pending_action_ids": [
                a["action_id"] for a in gated if a.get("status") == "awaiting_approval"
            ],
            "execution_enabled": False,
        }
        return ApprovalGateEvaluation(
            approval_required=True,
            approval_status=ApprovalStatus.AWAITING_HUMAN_APPROVAL,
            gated_actions=gated,
            interrupt_payload=interrupt_payload,
        )

    return ApprovalGateEvaluation(
        approval_required=False,
        approval_status=ApprovalStatus.NOT_REQUIRED,
        gated_actions=gated,
        interrupt_payload=None,
    )
