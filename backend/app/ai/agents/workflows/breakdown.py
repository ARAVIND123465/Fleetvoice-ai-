"""Vehicle breakdown planning workflow (planning-only; AI Task 11 adds live execution)."""

from typing import Any

from app.ai.agents.state import AgentState
from app.schemas.agent import ActionType, WorkflowStatus, WorkflowType

REQUIRED_BREAKDOWN_FIELDS: tuple[str, ...] = (
    "safety_confirmed",
    "location",
    "vehicle_id",
    "incident_description",
)


def run_breakdown_workflow(state: AgentState) -> dict[str, Any]:
    """Evaluate safety, track breakdown details, and propose recovery steps without dispatch."""
    entities = dict(state.get("extracted_entities") or {})
    collected = dict(state.get("collected_information") or {})
    for key in (
        "safety_confirmed",
        "location",
        "vehicle_id",
        "incident_description",
        "breakdown_type",
        "shipment_id",
    ):
        val = entities.get(key)
        if val is not None and val != "":
            collected[key] = val

    missing: list[str] = []
    if collected.get("safety_confirmed") is not True:
        missing.append("safety_confirmed")
    if not collected.get("location"):
        missing.append("location")
    if not collected.get("vehicle_id"):
        missing.append("vehicle_id")
    if not collected.get("incident_description") and not collected.get("breakdown_type"):
        missing.append("incident_description")

    # Propose operational actions once breakdown report exists (always policy-gated & unexecuted)
    proposed_drafts: list[dict[str, Any]] = [
        {
            "action_id": "act_brk_incident",
            "action_type": ActionType.CREATE_INCIDENT.value,
            "description": "Create vehicle breakdown incident record for operations review.",
            "parameters": {
                "vehicle_id": collected.get("vehicle_id"),
                "location": collected.get("location"),
                "breakdown_type": collected.get("breakdown_type") or "unspecified",
                "safety_confirmed": bool(collected.get("safety_confirmed") is True),
            },
            "requires_approval": True,
        },
        {
            "action_id": "act_brk_notify_dispatch",
            "action_type": ActionType.NOTIFY_DISPATCHER.value,
            "description": "Alert regional fleet dispatcher with breakdown summary and location.",
            "parameters": {
                "vehicle_id": collected.get("vehicle_id"),
                "location": collected.get("location"),
            },
            "requires_approval": False,
        },
    ]

    if collected.get("location") or collected.get("vehicle_id"):
        proposed_drafts.append(
            {
                "action_id": "act_brk_recovery",
                "action_type": ActionType.REQUEST_RECOVERY.value,
                "description": (
                    "Proposed roadside recovery dispatch pending dispatcher approval "
                    "(not yet dispatched)."
                ),
                "parameters": {
                    "vehicle_id": collected.get("vehicle_id"),
                    "location": collected.get("location"),
                },
                "requires_approval": True,
            }
        )

    status = (
        WorkflowStatus.COLLECTING_INFO.value if missing else WorkflowStatus.AWAITING_APPROVAL.value
    )
    return {
        "selected_workflow": WorkflowType.BREAKDOWN.value,
        "collected_information": collected,
        "missing_information": missing,
        "workflow_status": status,
        "proposed_actions": proposed_drafts,
        "step_count": int(state.get("step_count", 0)) + 1,
    }
