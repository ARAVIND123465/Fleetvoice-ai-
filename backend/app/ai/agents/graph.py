"""LangGraph StateGraph assembly with conditional routing, safety gates & checkpoints."""

from langgraph.graph import END, START, StateGraph

from app.ai.agents.configuration import AgentRuntimeConfig
from app.ai.agents.nodes import (
    build_action_planner_node,
    build_approval_gate_node,
    build_context_builder_node,
    build_entity_extractor_node,
    build_error_handler_node,
    build_information_collector_node,
    build_input_validation_node,
    build_intent_classifier_node,
    build_response_generator_node,
    build_safety_check_node,
    build_workflow_router_node,
)
from app.ai.agents.registry import WORKFLOW_HANDLERS
from app.ai.agents.state import AgentState
from app.ai.language.context_manager import ConversationLanguageContextManager
from app.ai.language.detector import LanguageDetector
from app.ai.language.language_registry import LanguageRegistry
from app.ai.llm.base import BaseLLMProvider
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.memory.session_store import InMemoryConversationStore
from app.schemas.agent import SafetyStatus, WorkflowType


def _route_after_validation(state: AgentState) -> str:
    return "error_handler" if state.get("error_code") else "safety_check"


def _route_after_safety(state: AgentState) -> str:
    if state.get("safety_status") == SafetyStatus.BLOCKED.value:
        return "response_generator"
    return "context_builder"


def _route_after_intent(state: AgentState) -> str:
    return "error_handler" if state.get("error_code") else "entity_extractor"


def _route_after_workflow_router(state: AgentState) -> str:
    selected = str(state.get("selected_workflow", WorkflowType.GENERAL_ASSISTANT.value))
    mapping = {
        WorkflowType.BREAKDOWN.value: "workflow_breakdown",
        WorkflowType.SHIPMENT_TRACKING.value: "workflow_shipment_tracking",
        WorkflowType.DELIVERY_DELAY.value: "workflow_delivery_delay",
        WorkflowType.WAREHOUSE_WAITING.value: "workflow_warehouse_waiting",
        WorkflowType.DRIVER_CHECKIN.value: "workflow_driver_checkin",
        WorkflowType.GENERAL_ASSISTANT.value: "workflow_general_assistant",
    }
    return mapping.get(selected, "workflow_general_assistant")


def _route_after_information_collector(state: AgentState) -> str:
    actions = state.get("proposed_actions") or []
    return "action_planner" if actions else "response_generator"


def _route_after_response(state: AgentState) -> str:
    return "error_handler" if state.get("error_code") else END


def build_logistics_agent_graph(
    *,
    config: AgentRuntimeConfig,
    provider: BaseLLMProvider,
    memory_store: InMemoryConversationStore,
    language_registry: LanguageRegistry,
    language_detector: LanguageDetector,
    language_context: ConversationLanguageContextManager,
    switch_confirmation: bool = True,
    checkpointer=None,
    memory_manager: UnifiedConversationMemoryManager | None = None,
):
    """Compile the modular LangGraph logistics workflow DAG with optional InMemorySaver."""
    builder: StateGraph = StateGraph(AgentState)

    builder.add_node(
        "input_validation",
        build_input_validation_node(max_input_length=config.max_input_length),
    )
    builder.add_node("safety_check", build_safety_check_node())
    builder.add_node(
        "context_builder",
        build_context_builder_node(
            memory_store=memory_store,
            language_registry=language_registry,
            language_detector=language_detector,
            language_context=language_context,
            switch_confirmation=switch_confirmation,
            max_history_messages=config.max_history_messages,
        ),
    )
    builder.add_node(
        "intent_classifier",
        build_intent_classifier_node(provider=provider),
    )
    builder.add_node(
        "entity_extractor",
        build_entity_extractor_node(memory_manager=memory_manager),
    )
    builder.add_node(
        "workflow_router",
        build_workflow_router_node(memory_manager=memory_manager),
    )

    # Modular workflow branches registered deterministically
    builder.add_node("workflow_breakdown", WORKFLOW_HANDLERS[WorkflowType.BREAKDOWN])
    builder.add_node(
        "workflow_shipment_tracking", WORKFLOW_HANDLERS[WorkflowType.SHIPMENT_TRACKING]
    )
    builder.add_node("workflow_delivery_delay", WORKFLOW_HANDLERS[WorkflowType.DELIVERY_DELAY])
    builder.add_node(
        "workflow_warehouse_waiting", WORKFLOW_HANDLERS[WorkflowType.WAREHOUSE_WAITING]
    )
    builder.add_node("workflow_driver_checkin", WORKFLOW_HANDLERS[WorkflowType.DRIVER_CHECKIN])
    builder.add_node(
        "workflow_general_assistant", WORKFLOW_HANDLERS[WorkflowType.GENERAL_ASSISTANT]
    )

    builder.add_node("information_collector", build_information_collector_node())
    builder.add_node(
        "action_planner",
        build_action_planner_node(execution_enabled=config.tool_execution_enabled),
    )
    builder.add_node(
        "approval_gate",
        build_approval_gate_node(default_require_approval=config.require_approval),
    )
    builder.add_node(
        "response_generator",
        build_response_generator_node(
            provider=provider,
            memory_store=memory_store,
            language_registry=language_registry,
            memory_manager=memory_manager,
        ),
    )
    builder.add_node("error_handler", build_error_handler_node())

    builder.add_edge(START, "input_validation")
    builder.add_conditional_edges(
        "input_validation",
        _route_after_validation,
        {"error_handler": "error_handler", "safety_check": "safety_check"},
    )
    builder.add_conditional_edges(
        "safety_check",
        _route_after_safety,
        {"response_generator": "response_generator", "context_builder": "context_builder"},
    )
    builder.add_edge("context_builder", "intent_classifier")
    builder.add_conditional_edges(
        "intent_classifier",
        _route_after_intent,
        {"error_handler": "error_handler", "entity_extractor": "entity_extractor"},
    )
    builder.add_edge("entity_extractor", "workflow_router")
    builder.add_conditional_edges(
        "workflow_router",
        _route_after_workflow_router,
        {
            "workflow_breakdown": "workflow_breakdown",
            "workflow_shipment_tracking": "workflow_shipment_tracking",
            "workflow_delivery_delay": "workflow_delivery_delay",
            "workflow_warehouse_waiting": "workflow_warehouse_waiting",
            "workflow_driver_checkin": "workflow_driver_checkin",
            "workflow_general_assistant": "workflow_general_assistant",
        },
    )

    for workflow_node in (
        "workflow_breakdown",
        "workflow_shipment_tracking",
        "workflow_delivery_delay",
        "workflow_warehouse_waiting",
        "workflow_driver_checkin",
        "workflow_general_assistant",
    ):
        builder.add_edge(workflow_node, "information_collector")

    builder.add_conditional_edges(
        "information_collector",
        _route_after_information_collector,
        {"action_planner": "action_planner", "response_generator": "response_generator"},
    )
    builder.add_edge("action_planner", "approval_gate")
    builder.add_edge("approval_gate", "response_generator")
    builder.add_conditional_edges(
        "response_generator",
        _route_after_response,
        {"error_handler": "error_handler", END: END},
    )
    builder.add_edge("error_handler", END)

    return builder.compile(checkpointer=checkpointer)
