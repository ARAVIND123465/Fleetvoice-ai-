"""Working memory coordinator synchronizing validated operational objective & slots."""

import time
from typing import Any

from app.ai.memory.schemas import UnifiedSessionMemory

OBJECTIVE_BY_WORKFLOW: dict[str, str] = {
    "breakdown": "Prepare breakdown recovery assistance safely",
    "shipment_tracking": "Review shipment milestone & status inquiry",
    "delivery_delay": "Coordinate shipment delay ETA & dispatcher notice",
    "warehouse_waiting": "Coordinate dock queue escalation proposal",
    "driver_checkin": "Log driver trip progress check-in",
    "general_assistant": "Assist with general FleetVoice AI inquiry",
}


def sync_working_memory(
    session: UnifiedSessionMemory,
    *,
    intent: str | None = None,
    workflow: str | None = None,
    workflow_status: str | None = None,
    missing_information: list[str] | None = None,
    proposed_actions: list[dict[str, Any]] | None = None,
) -> None:
    """Update WorkingMemoryState strictly from validated entities & server workflow state."""
    wm = session.working_memory
    now_epoch = int(time.time())

    if intent:
        wm.active_intent = intent
    if workflow:
        wm.active_workflow = workflow
        wm.current_objective = OBJECTIVE_BY_WORKFLOW.get(workflow, wm.current_objective)
    if workflow_status:
        wm.workflow_status = workflow_status
    if missing_information is not None:
        wm.missing_information = list(missing_information)
    if proposed_actions is not None:
        # Never mark proposed actions executed from memory alone
        safe_actions: list[dict[str, Any]] = []
        for act in proposed_actions:
            cloned = dict(act)
            if cloned.get("status") == "executed":
                cloned["status"] = "proposed"
            safe_actions.append(cloned)
        wm.pending_proposed_actions = safe_actions

    confirmed = session.confirmed_entities
    if "location" in confirmed:
        wm.reported_location = str(confirmed["location"].value)
    if "vehicle_id" in confirmed:
        wm.vehicle_id = str(confirmed["vehicle_id"].value)
    if "shipment_id" in confirmed:
        wm.shipment_id = str(confirmed["shipment_id"].value)
    if "safety_confirmation" in confirmed:
        wm.safety_confirmed = bool(confirmed["safety_confirmation"].value)
    if "breakdown_description" in confirmed:
        wm.reported_problem = str(confirmed["breakdown_description"].value)

    wm.last_updated_epoch = now_epoch
    session.memory_version += 1
