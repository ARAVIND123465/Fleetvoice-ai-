"""Controlled simulated execution adapters and LangGraph `Command(resume=...)` handler."""

import asyncio
import secrets
from datetime import UTC, datetime
from typing import Any

from langgraph.types import Command

from app.ai.approvals.audit_service import ApprovalAuditService
from app.ai.approvals.exceptions import ApprovalConflictError, ApprovalExecutionBlockedError
from app.ai.approvals.execution_guard import verify_execution_guard
from app.ai.approvals.notification_service import ApprovalNotificationService
from app.ai.approvals.repository import InMemoryApprovalRepository
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalRequest,
    ExecutionStatus,
    ReviewerPrincipal,
    SimulatedExecutionResult,
)
from app.ai.approvals.validator import validate_transition


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


_SIM_MESSAGES: dict[str, str] = {
    "CREATE_INCIDENT": "Simulated incident record created. No production database modified.",
    "REQUEST_RECOVERY": (
        "The recovery request has been completed in the simulation. "
        "No real recovery vehicle has been dispatched."
    ),
    "REQUEST_REPLACEMENT_VEHICLE": (
        "Replacement vehicle assignment completed in simulation. No real vehicle was assigned."
    ),
    "COORDINATE_CARGO_TRANSFER": (
        "Cargo transfer plan logged in simulation. No physical transfer initiated."
    ),
    "UPDATE_ETA": (
        "Shipment ETA updated in simulation. Customer record in production was not modified."
    ),
    "NOTIFY_DISPATCHER": (
        "Simulated dispatcher alert recorded in memory. No external alert was sent."
    ),
    "NOTIFY_CUSTOMER": (
        "Simulated customer notification prepared and logged. No real SMS/email/call was sent."
    ),
    "APPROVE_EXPENDITURE": (
        "Simulated expenditure authorization recorded. No real payment occurred."
    ),
    "ESCALATE_TO_HUMAN": (
        "Simulated escalation logged for operations manager review. No real human contacted."
    ),
    "RESOLVE_INCIDENT": (
        "Incident marked resolved in simulation based on verified simulated steps."
    ),
}


class ApprovalResumeHandler:
    """Executes approved actions strictly in simulation and resumes LangGraph threads."""

    def __init__(
        self,
        *,
        repository: InMemoryApprovalRepository,
        audit_service: ApprovalAuditService,
        notification_service: ApprovalNotificationService,
        execution_mode: str = "simulation",
        external_execution_enabled: bool = False,
        max_concurrent_executions: int = 2,
    ) -> None:
        self._repo = repository
        self._audit = audit_service
        self._notifications = notification_service
        self._execution_mode = execution_mode
        self._external_execution_enabled = external_execution_enabled
        self._semaphore = asyncio.Semaphore(max_concurrent_executions)

    async def execute_approved_simulation(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        simulate_failure: bool = False,
    ) -> tuple[ApprovalRequest, SimulatedExecutionResult]:
        """Revalidate execution guard and run controlled simulated adapter exactly once."""
        async with self._semaphore:
            lock = self._repo.get_approval_lock(approval_id)
            with lock:
                req = self._repo.get(approval_id)
                verify_execution_guard(
                    req=req,
                    reviewer=reviewer,
                    execution_mode=self._execution_mode,
                    external_execution_enabled=self._external_execution_enabled,
                    executed_idempotency_keys=self._repo.executed_idempotency_keys(),
                )
                validate_transition(req.status, ApprovalLifecycleStatus.EXECUTING)

                if not self._repo.mark_executed_key(req.idempotency_key):
                    raise ApprovalExecutionBlockedError(
                        "Duplicate simulated execution prevented by idempotency key."
                    )

                exec_id = f"exec_{secrets.token_hex(6)}"
                executing = req.model_copy(
                    update={
                        "status": ApprovalLifecycleStatus.EXECUTING,
                        "execution_id": exec_id,
                        "execution_status": ExecutionStatus.EXECUTING,
                        "version": req.version + 1,
                    }
                )
                self._repo.save(executing)
                self._audit.record(
                    event_type="execution_started",
                    actor_reference=reviewer.reviewer_id,
                    approval_id=approval_id,
                    action_id=req.action_id,
                    previous_status=ApprovalLifecycleStatus.APPROVED.value,
                    updated_status=ApprovalLifecycleStatus.EXECUTING.value,
                    correlation_id=req.agent_run_id,
                    summary=f"Started controlled simulation for {req.action_type}.",
                )

            now_iso = _utc_now_iso()
            if simulate_failure:
                result = SimulatedExecutionResult(
                    execution_id=exec_id,
                    approval_id=approval_id,
                    action_type=req.action_type,
                    status=ExecutionStatus.EXECUTION_FAILED,
                    message="Simulated execution failed intentionally for fault-tolerance check.",
                    simulated_reference_id=f"SIM-FAIL-{secrets.token_hex(3).upper()}",
                    external_operation_executed=False,
                    details={"reason": "simulated_adapter_failure"},
                    executed_at=now_iso,
                    simulation=True,
                )
                final_status = ApprovalLifecycleStatus.EXECUTION_FAILED
                audit_evt = "execution_failed"
            else:
                result = SimulatedExecutionResult(
                    execution_id=exec_id,
                    approval_id=approval_id,
                    action_type=req.action_type,
                    status=ExecutionStatus.EXECUTED_SIMULATION,
                    message=_SIM_MESSAGES.get(
                        req.action_type.upper(),
                        "Simulated operation completed. No external system was modified.",
                    ),
                    simulated_reference_id=f"SIM-{secrets.token_hex(4).upper()}",
                    external_operation_executed=False,
                    details={
                        "parameters": dict(req.validated_parameters),
                        "plan_id": req.plan_id,
                        "plan_version": req.plan_version,
                    },
                    executed_at=now_iso,
                    simulation=True,
                )
                final_status = ApprovalLifecycleStatus.EXECUTED
                audit_evt = "execution_completed"

            with lock:
                current = self._repo.get(approval_id)
                validate_transition(current.status, final_status)
                updated = current.model_copy(
                    update={
                        "status": final_status,
                        "execution_status": result.status,
                        "execution_result": result.model_dump(mode="json"),
                        "version": current.version + 1,
                    }
                )
                self._repo.save(updated)
                self._audit.record(
                    event_type=audit_evt,
                    actor_reference=reviewer.reviewer_id,
                    approval_id=approval_id,
                    action_id=req.action_id,
                    previous_status=ApprovalLifecycleStatus.EXECUTING.value,
                    updated_status=final_status.value,
                    correlation_id=req.agent_run_id,
                    summary=result.message,
                )
                self._notifications.notify(
                    event_type=audit_evt,
                    title=(
                        f"Simulated execution completed: {approval_id}"
                        if final_status == ApprovalLifecycleStatus.EXECUTED
                        else f"Execution failed: {approval_id}"
                    ),
                    message=result.message,
                    approval_id=approval_id,
                    priority=req.priority,
                )
            return updated, result

    async def resume_langgraph_thread(
        self,
        *,
        graph: Any | None,
        approval: ApprovalRequest,
        resume_payload: dict[str, Any],
    ) -> bool:
        """Resume an interrupted LangGraph thread exactly once using `Command(resume=...)`."""
        if graph is None:
            return False
        if not self._repo.mark_resumed(approval.approval_id):
            raise ApprovalConflictError(
                f"LangGraph thread for approval '{approval.approval_id}' was already resumed."
            )

        config = {"configurable": {"thread_id": approval.thread_id}}
        cmd = Command(resume=resume_payload)

        ainvoke = getattr(graph, "ainvoke", None)
        if callable(ainvoke):
            await ainvoke(cmd, config=config)
        else:
            graph.invoke(cmd, config=config)

        self._audit.record(
            event_type="workflow_resumed",
            actor_reference="langgraph_resume_handler",
            approval_id=approval.approval_id,
            action_id=approval.action_id,
            previous_status=ApprovalLifecycleStatus.PENDING.value,
            updated_status=approval.status.value,
            correlation_id=approval.agent_run_id,
            summary=f"Resumed authorized thread '{approval.thread_id}' with reviewer decision.",
        )
        return True
