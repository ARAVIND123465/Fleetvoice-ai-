"""LangGraph Node 09: Human-in-the-loop approval policy gate."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.policies.approval_policy import evaluate_approval_gate
from app.ai.agents.state import AgentState
from app.schemas.agent import WorkflowStatus


def build_approval_gate_node(
    *, default_require_approval: bool = True
) -> Callable[[AgentState], dict]:
    """Enforce approval requirements on proposed actions and prepare AI Task 12 metadata."""

    def approval_gate_node(state: AgentState) -> dict[str, Any]:
        actions = list(state.get("proposed_actions") or [])
        req_approval = bool(state.get("trusted_require_approval", default_require_approval))

        decision = evaluate_approval_gate(
            actions,
            require_approval_flag=req_approval,
            run_id=str(state.get("run_id", "")),
            session_id=str(state.get("session_id", "")),
            workflow=str(state.get("selected_workflow", "general_assistant")),
        )

        missing = list(state.get("missing_information") or [])
        next_status = str(state.get("workflow_status") or WorkflowStatus.COMPLETED.value)
        if not missing:
            next_status = (
                WorkflowStatus.AWAITING_APPROVAL.value
                if decision.approval_required
                else WorkflowStatus.COMPLETED.value
            )

        return {
            "proposed_actions": decision.gated_actions,
            "approval_required": decision.approval_required,
            "approval_status": decision.approval_status.value,
            "trusted_approval_payload": decision.interrupt_payload,
            "workflow_status": next_status,
            "step_count": int(state.get("step_count", 0)) + 1,
        }

    return approval_gate_node
