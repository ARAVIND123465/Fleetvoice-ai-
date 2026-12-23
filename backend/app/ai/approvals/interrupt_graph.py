"""Real LangGraph interrupt/resume workflow for approval-gated logistics operations."""

from typing import Any, TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph

from app.ai.approvals.interrupt_handler import ApprovalInterruptHandler
from app.ai.approvals.messages import get_voice_approval_message
from app.ai.approvals.schemas import ApprovalPriority


class ApprovalFlowState(TypedDict, total=False):
    session_id: str
    thread_id: str
    agent_run_id: str
    action_id: str
    action_type: str
    action_description: str
    validated_parameters: dict[str, Any]
    plan_id: str
    plan_version: int
    incident_id: str | None
    incident_version: int
    workflow: str
    language: str
    priority: str
    estimated_cost: float | None
    safety_confirmed: bool
    approval_id: str
    decision: str
    execution_status: str
    execution_result: dict[str, Any] | None
    outcome_message: str


def build_approval_interrupt_graph(
    *,
    interrupt_handler: ApprovalInterruptHandler,
    checkpointer: InMemorySaver | None = None,
):
    """Compile a replay-safe LangGraph DAG that pauses via `interrupt()` for human review."""

    def prepare_and_interrupt(state: ApprovalFlowState) -> dict[str, Any]:
        # Idempotent creation ensures node replay on resume never duplicates approvals
        approval, _ = interrupt_handler.create_idempotent_request(
            session_id=state["session_id"],
            thread_id=state["thread_id"],
            agent_run_id=state["agent_run_id"],
            action_id=state["action_id"],
            action_type=state["action_type"],
            action_description=state["action_description"],
            validated_parameters=dict(state.get("validated_parameters") or {}),
            plan_id=state.get("plan_id"),
            plan_version=int(state.get("plan_version", 1)),
            incident_id=state.get("incident_id"),
            incident_version=int(state.get("incident_version", 1)),
            workflow=state.get("workflow", "breakdown"),
            language=state.get("language", "en-IN"),
            priority=ApprovalPriority(state.get("priority", "high")),
            estimated_cost=state.get("estimated_cost"),
            safety_confirmed=bool(state.get("safety_confirmed", False)),
        )
        resume_val = interrupt_handler.pause_with_interrupt(approval)
        decision = str((resume_val or {}).get("decision", "REJECT"))
        exec_status = str((resume_val or {}).get("execution_status", "not_started"))
        exec_result = (resume_val or {}).get("execution_result")
        return {
            "approval_id": approval.approval_id,
            "decision": decision,
            "execution_status": exec_status,
            "execution_result": exec_result,
        }

    def finalize_outcome(state: ApprovalFlowState) -> dict[str, Any]:
        lang = state.get("language", "en-IN")
        decision = state.get("decision", "REJECT")
        exec_status = state.get("execution_status", "not_started")
        if decision == "APPROVE" and exec_status == "executed_simulation":
            key = "executed_simulation"
        elif decision == "APPROVE" and exec_status == "execution_failed":
            key = "execution_failed"
        elif decision == "REQUEST_REVISION":
            key = "revision_requested"
        else:
            key = "rejected"
        return {"outcome_message": get_voice_approval_message(lang, key)}

    builder: StateGraph = StateGraph(ApprovalFlowState)
    builder.add_node("approval_interrupt_gate", prepare_and_interrupt)
    builder.add_node("finalize_outcome", finalize_outcome)
    builder.add_edge(START, "approval_interrupt_gate")
    builder.add_edge("approval_interrupt_gate", "finalize_outcome")
    builder.add_edge("finalize_outcome", END)
    return builder.compile(checkpointer=checkpointer or InMemorySaver())
