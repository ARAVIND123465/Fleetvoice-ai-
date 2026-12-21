"""General logistics, language change, human support, and fallback workflow."""

from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import ActionType, AgentIntent, WorkflowStatus, WorkflowType


def run_general_assistant_workflow(state: AgentState) -> dict[str, Any]:
    """Handle general logistics Q&A, language switching, human handoff, or unknown intent."""
    intent_raw = str(state.get("intent", AgentIntent.UNKNOWN.value))
    proposed_drafts: list[dict[str, Any]] = []
    missing: list[str] = []

    if intent_raw == AgentIntent.HUMAN_SUPPORT_REQUEST.value:
        proposed_drafts.append(
            {
                "action_id": "act_gen_escalate",
                "action_type": ActionType.ESCALATE_TO_HUMAN.value,
                "description": (
                    "Proposed transfer to human fleet dispatcher queue "
                    "(awaiting operator availability)."
                ),
                "parameters": {"reason": "caller_requested_human_support"},
                "requires_approval": True,
            }
        )
        status = WorkflowStatus.AWAITING_APPROVAL.value
    elif intent_raw == AgentIntent.UNKNOWN.value:
        missing.append("clarification")
        status = WorkflowStatus.COLLECTING_INFO.value
    else:
        status = WorkflowStatus.COMPLETED.value

    return {
        "selected_workflow": WorkflowType.GENERAL_ASSISTANT.value,
        "collected_information": dict(state.get("collected_information") or {}),
        "missing_information": missing,
        "workflow_status": status,
        "proposed_actions": proposed_drafts,
        "step_count": int(state.get("step_count", 0)) + 1,
    }
