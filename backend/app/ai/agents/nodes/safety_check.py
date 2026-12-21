"""LangGraph Node 02: Deterministic operational & policy safety check."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.policies.safety_policy import evaluate_user_safety
from app.ai.agents.state import AgentState
from app.schemas.agent import WorkflowStatus


def build_safety_check_node() -> Callable[[AgentState], dict[str, Any]]:
    """Evaluate prompt-injection, driving-safety, and policy restrictions before LLM routing."""

    def safety_check_node(state: AgentState) -> dict[str, Any]:
        user_text = str(state.get("user_input", ""))
        evaluation = evaluate_user_safety(user_text)
        next_step = int(state.get("step_count", 0)) + 1

        updates: dict[str, Any] = {
            "safety_status": evaluation.status.value,
            "trusted_safety_reason": evaluation.reason,
            "step_count": next_step,
        }
        if evaluation.blocked:
            updates["workflow_status"] = WorkflowStatus.SAFETY_BLOCKED.value
        return updates

    return safety_check_node
