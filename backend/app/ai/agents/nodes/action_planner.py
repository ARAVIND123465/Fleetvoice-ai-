"""LangGraph Node 08: Policy-validated action planning (planning-only; zero execution)."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.policies.action_policy import validate_and_constrain_actions
from app.ai.agents.state import AgentState


def build_action_planner_node(*, execution_enabled: bool = False) -> Callable[[AgentState], dict]:
    """Validate proposed actions against strict allowlists, permissions, and scope limits."""

    def action_planner_node(state: AgentState) -> dict[str, Any]:
        raw_actions = list(state.get("proposed_actions") or [])
        public_demo_mode = state.get("trusted_scope") == "public_demo"

        sanitized = validate_and_constrain_actions(
            raw_actions,
            execution_enabled=execution_enabled,
            public_demo_mode=public_demo_mode,
        )
        return {
            "proposed_actions": sanitized,
            "tool_results": [],
            "step_count": int(state.get("step_count", 0)) + 1,
        }

    return action_planner_node
