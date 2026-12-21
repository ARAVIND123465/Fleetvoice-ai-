"""LangGraph Node 01: Validate and sanitize raw untrusted user message."""

import re
from collections.abc import Callable
from typing import Any

from langchain_core.messages import HumanMessage

from app.ai.agents.state import AgentState
from app.schemas.agent import SafetyStatus, WorkflowStatus

_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def build_input_validation_node(*, max_input_length: int = 2000) -> Callable[[AgentState], dict]:
    """Return node checking text presence, control-character sanitization, and step start."""

    def input_validation_node(state: AgentState) -> dict[str, Any]:
        raw = str(state.get("user_input", "") or "")
        cleaned = _CONTROL_CHAR_RE.sub("", raw).strip()
        next_step = int(state.get("step_count", 0)) + 1

        if not cleaned:
            return {
                "user_input": "",
                "error_code": "INVALID_INPUT",
                "trusted_error_message": "Please enter a non-empty message for FleetVoice AI.",
                "workflow_status": WorkflowStatus.ERROR.value,
                "safety_status": SafetyStatus.PENDING.value,
                "step_count": next_step,
            }

        if len(cleaned) > max_input_length:
            return {
                "user_input": cleaned[:max_input_length],
                "error_code": "INPUT_TOO_LONG",
                "trusted_error_message": (
                    f"Message exceeds the maximum {max_input_length}-character limit."
                ),
                "workflow_status": WorkflowStatus.ERROR.value,
                "safety_status": SafetyStatus.PENDING.value,
                "step_count": next_step,
            }

        return {
            "user_input": cleaned,
            "messages": [HumanMessage(content=cleaned)],
            "workflow_status": WorkflowStatus.VALIDATING.value,
            "safety_status": SafetyStatus.PENDING.value,
            "error_code": None,
            "trusted_error_message": None,
            "proposed_actions": [],
            "tool_results": [],
            "step_count": next_step,
        }

    return input_validation_node
