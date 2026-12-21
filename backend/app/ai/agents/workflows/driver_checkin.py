"""Driver check-in planning workflow (respects privacy & avoids unnecessary PII)."""

from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import ActionType, WorkflowStatus, WorkflowType


def run_driver_checkin_workflow(state: AgentState) -> dict[str, Any]:
    """Capture trip progress, route location, delays, and incidents without excessive PII."""
    entities = dict(state.get("extracted_entities") or {})
    collected = dict(state.get("collected_information") or {})
    # Intentionally record only operational fields; avoid storing unnecessary driver PII
    for key in (
        "vehicle_id",
        "shipment_id",
        "location",
        "destination",
        "delay_duration",
        "incident_description",
    ):
        val = entities.get(key)
        if val is not None and val != "":
            collected[key] = val

    missing: list[str] = []
    if not collected.get("vehicle_id") and not collected.get("shipment_id"):
        missing.append("vehicle_or_shipment_id")
    if not collected.get("location"):
        missing.append("location")

    proposed_drafts: list[dict[str, Any]] = []
    if collected.get("delay_duration") or collected.get("incident_description"):
        proposed_drafts.append(
            {
                "action_id": "act_chk_notify",
                "action_type": ActionType.NOTIFY_DISPATCHER.value,
                "description": "Draft check-in status update with reported delay/issue note.",
                "parameters": {
                    "vehicle_id": collected.get("vehicle_id"),
                    "shipment_id": collected.get("shipment_id"),
                    "location": collected.get("location"),
                    "delay_duration": collected.get("delay_duration"),
                },
                "requires_approval": True,
            }
        )

    return {
        "selected_workflow": WorkflowType.DRIVER_CHECKIN.value,
        "collected_information": collected,
        "missing_information": missing,
        "workflow_status": (
            WorkflowStatus.COLLECTING_INFO.value
            if missing
            else (
                WorkflowStatus.AWAITING_APPROVAL.value
                if proposed_drafts
                else WorkflowStatus.COMPLETED.value
            )
        ),
        "proposed_actions": proposed_drafts,
        "step_count": int(state.get("step_count", 0)) + 1,
    }
