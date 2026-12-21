"""Deterministic intent-to-workflow routing registry."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.state import AgentState
from app.ai.agents.workflows import (
    run_breakdown_workflow,
    run_delivery_delay_workflow,
    run_driver_checkin_workflow,
    run_general_assistant_workflow,
    run_shipment_tracking_workflow,
    run_warehouse_waiting_workflow,
)
from app.schemas.agent import AgentIntent, WorkflowType

WorkflowHandler = Callable[[AgentState], dict[str, Any]]

INTENT_TO_WORKFLOW: dict[AgentIntent, WorkflowType] = {
    AgentIntent.VEHICLE_BREAKDOWN: WorkflowType.BREAKDOWN,
    AgentIntent.SHIPMENT_TRACKING: WorkflowType.SHIPMENT_TRACKING,
    AgentIntent.DELIVERY_DELAY: WorkflowType.DELIVERY_DELAY,
    AgentIntent.WAREHOUSE_WAITING: WorkflowType.WAREHOUSE_WAITING,
    AgentIntent.DRIVER_CHECK_IN: WorkflowType.DRIVER_CHECKIN,
    AgentIntent.GENERAL_LOGISTICS_QUERY: WorkflowType.GENERAL_ASSISTANT,
    AgentIntent.LANGUAGE_CHANGE: WorkflowType.GENERAL_ASSISTANT,
    AgentIntent.HUMAN_SUPPORT_REQUEST: WorkflowType.GENERAL_ASSISTANT,
    AgentIntent.UNKNOWN: WorkflowType.GENERAL_ASSISTANT,
}

WORKFLOW_HANDLERS: dict[WorkflowType, WorkflowHandler] = {
    WorkflowType.BREAKDOWN: run_breakdown_workflow,
    WorkflowType.SHIPMENT_TRACKING: run_shipment_tracking_workflow,
    WorkflowType.DELIVERY_DELAY: run_delivery_delay_workflow,
    WorkflowType.WAREHOUSE_WAITING: run_warehouse_waiting_workflow,
    WorkflowType.DRIVER_CHECKIN: run_driver_checkin_workflow,
    WorkflowType.GENERAL_ASSISTANT: run_general_assistant_workflow,
}


def resolve_workflow_for_intent(raw_intent: str) -> WorkflowType:
    """Resolve validated AgentIntent deterministically to its modular workflow branch."""
    try:
        intent = AgentIntent(raw_intent)
    except ValueError:
        intent = AgentIntent.UNKNOWN
    return INTENT_TO_WORKFLOW.get(intent, WorkflowType.GENERAL_ASSISTANT)
