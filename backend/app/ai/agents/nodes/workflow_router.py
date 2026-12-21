"""LangGraph Node 06: Deterministic intent-to-workflow router with workflow switching."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.registry import resolve_workflow_for_intent
from app.ai.agents.state import AgentState
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.memory.workflow_memory import handle_workflow_transition


def build_workflow_router_node(
    *,
    memory_manager: UnifiedConversationMemoryManager | None = None,
) -> Callable[[AgentState], dict[str, Any]]:
    """Route validated intent deterministically while isolating workflow switches."""

    def workflow_router_node(state: AgentState) -> dict[str, Any]:
        intent_raw = str(state.get("intent", "UNKNOWN"))
        selected = resolve_workflow_for_intent(intent_raw)
        next_step = int(state.get("step_count", 0)) + 1

        updates: dict[str, Any] = {
            "selected_workflow": selected.value,
            "step_count": next_step,
        }

        if memory_manager is not None and memory_manager.config.enabled:
            session_id = str(state["session_id"])
            scope = state.get("trusted_scope", "internal")
            rec = memory_manager.ensure_session(session_id, scope=scope)  # type: ignore[arg-type]
            switched, restored = handle_workflow_transition(
                rec,
                next_intent=intent_raw,
                next_workflow=selected.value,
                user_text=str(state.get("user_input", "")),
            )
            if switched:
                updates["selected_workflow"] = rec.working_memory.active_workflow or selected.value
                updates["intent"] = rec.working_memory.active_intent or intent_raw
                updates["proposed_actions"] = []
                # Replace prior workflow slots cleanly so unrelated trips/breakdowns never mix
                if restored:
                    updates["collected_information"] = {"__replace__": True, **restored}
                    updates["extracted_entities"] = {"__replace__": True, **restored}
                else:
                    fresh = dict(state.get("extracted_entities") or {})
                    updates["collected_information"] = {"__replace__": True, **fresh}
                    updates["extracted_entities"] = {"__replace__": True, **fresh}

        return updates

    return workflow_router_node
