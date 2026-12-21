"""Warehouse dock waiting escalation planning workflow."""

from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import ActionType, WorkflowStatus, WorkflowType


def run_warehouse_waiting_workflow(state: AgentState) -> dict[str, Any]:
    """Collect depot/warehouse name, shipment ID, wait time, and propose escalation."""
    entities = dict(state.get("extracted_entities") or {})
    collected = dict(state.get("collected_information") or {})
    for key in (
        "warehouse_name",
        "location",
        "shipment_id",
        "delay_duration",
        "incident_description",
    ):
        val = entities.get(key)
        if val is not None and val != "":
            collected[key] = val

    missing: list[str] = []
    if not collected.get("warehouse_name") and not collected.get("location"):
        missing.append("warehouse_name")
    if not collected.get("shipment_id"):
        missing.append("shipment_id")
    if not collected.get("delay_duration"):
        missing.append("waiting_duration")

    proposed_drafts: list[dict[str, Any]] = []
    if collected.get("warehouse_name") or collected.get("location") or collected.get("shipment_id"):
        proposed_drafts.append(
            {
                "action_id": "act_wh_escalate",
                "action_type": ActionType.ESCALATE_TO_HUMAN.value,
                "description": (
                    "Proposed warehouse bay wait escalation to operations coordinator "
                    "(warehouse staff not contacted automatically)."
                ),
                "parameters": {
                    "warehouse_name": collected.get("warehouse_name") or collected.get("location"),
                    "shipment_id": collected.get("shipment_id"),
                    "waiting_duration": collected.get("delay_duration"),
                    "status_note": collected.get("incident_description"),
                },
                "requires_approval": True,
            }
        )

    return {
        "selected_workflow": WorkflowType.WAREHOUSE_WAITING.value,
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
