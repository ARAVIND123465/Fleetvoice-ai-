"""LangGraph Node 06: Deterministic intent-to-workflow router."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.registry import resolve_workflow_for_intent
from app.ai.agents.state import AgentState


def build_workflow_router_node() -> Callable[[AgentState], dict[str, Any]]:
    """Map validated intent deterministically onto the specialized workflow branch."""

    def workflow_router_node(state: AgentState) -> dict[str, Any]:
        selected = resolve_workflow_for_intent(str(state.get("intent", "UNKNOWN")))
        return {
            "selected_workflow": selected.value,
            "step_count": int(state.get("step_count", 0)) + 1,
        }

    return workflow_router_node
