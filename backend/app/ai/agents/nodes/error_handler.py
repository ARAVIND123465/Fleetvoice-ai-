"""LangGraph Node 11: Sanitized failure & error fallback handler."""

from collections.abc import Callable
from typing import Any

from langchain_core.messages import AIMessage

from app.ai.agents.state import AgentState
from app.schemas.agent import ApprovalStatus, WorkflowStatus


def build_error_handler_node() -> Callable[[AgentState], dict[str, Any]]:
    """Produce a safe fallback response whenever graph validation or provider fails."""

    def error_handler_node(state: AgentState) -> dict[str, Any]:
        err_code = state.get("error_code") or "AGENT_EXECUTION_ERROR"
        safe_msg = state.get("trusted_error_message") or (
            "I could not complete this logistics request right now. Please try again briefly."
        )
        return {
            "error_code": err_code,
            "response_text": safe_msg,
            "messages": [AIMessage(content=safe_msg)],
            "workflow_status": WorkflowStatus.ERROR.value,
            "approval_required": False,
            "approval_status": ApprovalStatus.NOT_REQUIRED.value,
            "proposed_actions": [],
            "step_count": int(state.get("step_count", 0)) + 1,
        }

    return error_handler_node
