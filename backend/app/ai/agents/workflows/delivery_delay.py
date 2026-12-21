"""Delivery delay coordination workflow (proposes ETA & notification drafts only)."""

from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import ActionType, WorkflowStatus, WorkflowType


def run_delivery_delay_workflow(state: AgentState) -> dict[str, Any]:
    """Gather shipment, delay reason, location, and duration before proposing ETA actions."""
    entities = dict(state.get("extracted_entities") or {})
    collected = dict(state.get("collected_information") or {})
    for key in ("shipment_id", "incident_description", "location", "delay_duration", "vehicle_id"):
        val = entities.get(key)
        if val is not None and val != "":
            collected[key] = val

    missing: list[str] = []
    if not collected.get("shipment_id"):
        missing.append("shipment_id")
    if not collected.get("incident_description"):
        missing.append("delay_reason")
    if not collected.get("delay_duration"):
        missing.append("delay_duration")

    proposed_drafts: list[dict[str, Any]] = []
    if collected.get("shipment_id"):
        proposed_drafts.extend(
            [
                {
                    "action_id": "act_dly_lookup",
                    "action_type": ActionType.LOOKUP_SHIPMENT.value,
                    "description": f"Review scheduled milestones for {collected['shipment_id']}.",
                    "parameters": {"shipment_id": collected["shipment_id"]},
                    "requires_approval": False,
                },
                {
                    "action_id": "act_dly_eta",
                    "action_type": ActionType.UPDATE_ETA.value,
                    "description": "Prepare updated ETA calculation proposal for operator review.",
                    "parameters": {
                        "shipment_id": collected["shipment_id"],
                        "delay_duration": collected.get("delay_duration"),
                        "location": collected.get("location"),
                    },
                    "requires_approval": True,
                },
                {
                    "action_id": "act_dly_dispatcher",
                    "action_type": ActionType.NOTIFY_DISPATCHER.value,
                    "description": "Prepare delay alert notification for dispatcher.",
                    "parameters": {
                        "shipment_id": collected["shipment_id"],
                        "delay_reason": collected.get("incident_description"),
                    },
                    "requires_approval": False,
                },
                {
                    "action_id": "act_dly_customer",
                    "action_type": ActionType.NOTIFY_CUSTOMER.value,
                    "description": (
                        "Draft revised customer ETA notification pending human approval "
                        "(not sent yet)."
                    ),
                    "parameters": {
                        "shipment_id": collected["shipment_id"],
                        "delay_duration": collected.get("delay_duration"),
                    },
                    "requires_approval": True,
                },
            ]
        )

    return {
        "selected_workflow": WorkflowType.DELIVERY_DELAY.value,
        "collected_information": collected,
        "missing_information": missing,
        "workflow_status": (
            WorkflowStatus.COLLECTING_INFO.value
            if missing
            else WorkflowStatus.AWAITING_APPROVAL.value
        ),
        "proposed_actions": proposed_drafts,
        "step_count": int(state.get("step_count", 0)) + 1,
    }
