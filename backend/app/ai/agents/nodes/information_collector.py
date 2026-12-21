"""LangGraph Node 07: Missing information slot checker & anti-repeat guard."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import WorkflowStatus

FIELD_QUESTIONS_EN: dict[str, str] = {
    "safety_confirmed": "First, please confirm whether you are safely parked off the roadway.",
    "location": "What is your current highway, city, or landmark location?",
    "vehicle_id": "What is the vehicle registration number?",
    "incident_description": "Could you briefly describe the issue with the vehicle?",
    "shipment_id": "Which shipment ID (for example SHP-4812) is this regarding?",
    "delay_reason": "What is causing the delay?",
    "delay_duration": "Approximately how long is the expected delay or wait?",
    "warehouse_name": "Which warehouse or depot name are you waiting at?",
    "waiting_duration": "How long have you been waiting at the dock?",
    "vehicle_or_shipment_id": (
        "Which vehicle registration number or shipment ID are you checking in for?"
    ),
    "clarification": (
        "Could you share whether this is about a breakdown, shipment delay, "
        "warehouse wait, or tracking?"
    ),
}


def build_information_collector_node() -> Callable[[AgentState], dict[str, Any]]:
    """Track missing slots without repeatedly looping on unprovided fields."""

    def information_collector_node(state: AgentState) -> dict[str, Any]:
        missing = list(state.get("missing_information") or [])
        already_asked = list(state.get("trusted_asked_fields") or [])
        next_step = int(state.get("step_count", 0)) + 1

        if not missing:
            return {
                "step_count": next_step,
            }

        # Pick the first field that hasn't already been asked twice repeatedly
        unasked = [field for field in missing if field not in already_asked]
        next_field = unasked[0] if unasked else None
        asked_addition = [next_field] if next_field else []

        status = (
            WorkflowStatus.COLLECTING_INFO.value
            if next_field is not None
            else str(state.get("workflow_status") or WorkflowStatus.COLLECTING_INFO.value)
        )
        return {
            "missing_information": missing,
            "trusted_asked_fields": asked_addition,
            "workflow_status": status,
            "trusted_error_message": (
                FIELD_QUESTIONS_EN.get(next_field) if next_field is not None else None
            ),
            "step_count": next_step,
        }

    return information_collector_node
