"""Shipment tracking planning workflow (proposes shipment lookup without fake live GPS)."""

from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import ActionType, WorkflowStatus, WorkflowType


def run_shipment_tracking_workflow(state: AgentState) -> dict[str, Any]:
    """Collect shipment identifier and prepare a proposed lookup action without inventing ETAs."""
    entities = dict(state.get("extracted_entities") or {})
    collected = dict(state.get("collected_information") or {})
    for key in ("shipment_id", "destination", "location", "vehicle_id"):
        val = entities.get(key)
        if val is not None and val != "":
            collected[key] = val

    missing: list[str] = []
    if not collected.get("shipment_id"):
        missing.append("shipment_id")

    proposed_drafts: list[dict[str, Any]] = []
    if collected.get("shipment_id"):
        proposed_drafts.append(
            {
                "action_id": "act_shp_lookup",
                "action_type": ActionType.LOOKUP_SHIPMENT.value,
                "description": (
                    f"Proposed shipment status lookup for {collected['shipment_id']} "
                    "(live tracking tool not connected yet)."
                ),
                "parameters": {"shipment_id": collected["shipment_id"]},
                "requires_approval": False,
            }
        )

    return {
        "selected_workflow": WorkflowType.SHIPMENT_TRACKING.value,
        "collected_information": collected,
        "missing_information": missing,
        "workflow_status": (
            WorkflowStatus.COLLECTING_INFO.value if missing else WorkflowStatus.COMPLETED.value
        ),
        "proposed_actions": proposed_drafts,
        "step_count": int(state.get("step_count", 0)) + 1,
    }
