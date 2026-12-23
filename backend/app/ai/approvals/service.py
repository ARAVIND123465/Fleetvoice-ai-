"""FastAPI-facing ApprovalService integrating ApprovalManager, LangGraph & memory."""

from typing import Any

from fastapi import Request

from app.ai.approvals.manager import ApprovalManager
from app.ai.approvals.messages import get_voice_approval_message
from app.ai.approvals.permissions import require_permission
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalPermission,
    ApprovalPriority,
    ApprovalRequest,
    EscalationRecord,
    ExecutionStatus,
    ReviewerPrincipal,
    ReviewerRole,
)
from app.core.config import Settings, get_settings
from app.schemas.approval import (
    ApprovalDecisionResponse,
    ApprovalListResponse,
    ApprovalStatisticsResponse,
    ApprovalTimelineResponse,
    DevReviewerSessionRequest,
    DevReviewerSessionResponse,
)


class ApprovalService:
    """Application service exposing protected approval, escalation & timeline operations."""

    def __init__(
        self,
        *,
        settings: Settings,
        manager: ApprovalManager | None = None,
        graph_provider: Any | None = None,
        memory_manager: Any | None = None,
    ) -> None:
        self._settings = settings
        self.manager = manager or ApprovalManager(settings)
        self._graph_provider = graph_provider
        self._memory_manager = memory_manager

    def attach_runtime_links(
        self,
        *,
        graph_provider: Any | None = None,
        memory_manager: Any | None = None,
    ) -> None:
        if graph_provider is not None:
            self._graph_provider = graph_provider
        if memory_manager is not None:
            self._memory_manager = memory_manager

    def _get_graph(self) -> Any | None:
        if callable(self._graph_provider):
            return self._graph_provider()
        return self._graph_provider

    def _sync_memory(self, req: ApprovalRequest) -> None:
        if self._memory_manager is not None and hasattr(
            self._memory_manager, "record_approval_update"
        ):
            self._memory_manager.record_approval_update(
                session_id=req.session_id,
                approval_id=req.approval_id,
                action_type=req.action_type,
                approval_status=req.status.value,
                execution_status=req.execution_status.value,
                escalation_status=req.escalation_status.value,
                decision_reason=req.decision_reason,
                reviewed_at=req.reviewed_at,
                execution_result=req.execution_result,
            )

    def issue_dev_reviewer_session(
        self,
        payload: DevReviewerSessionRequest,
    ) -> DevReviewerSessionResponse:
        token, principal = self.manager.auth.issue_token(
            reviewer_id=payload.reviewer_id,
            display_name=payload.display_name,
            role=payload.role,
        )
        return DevReviewerSessionResponse(
            token=token,
            reviewer_id=principal.reviewer_id,
            display_name=principal.display_name,
            role=principal.role,
            permissions=principal.permissions,
            expires_at_epoch=principal.expires_at_epoch,
        )

    def verify_reviewer(self, token: str | None) -> ReviewerPrincipal:
        return self.manager.auth.verify_token(token)

    def list_approvals(
        self,
        *,
        reviewer: ReviewerPrincipal,
        status: ApprovalLifecycleStatus | None = None,
        action_type: str | None = None,
        priority: ApprovalPriority | None = None,
        incident_id: str | None = None,
        session_id: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> ApprovalListResponse:
        self.manager.ensure_enabled()
        require_permission(reviewer, ApprovalPermission.READ)
        self.manager.sweep_expirations_and_escalations()

        items = self.manager.repository.list_all()
        if status is not None:
            items = [i for i in items if i.status == status]
        if action_type:
            items = [i for i in items if i.action_type.upper() == action_type.upper()]
        if priority is not None:
            items = [i for i in items if i.priority == priority]
        if incident_id:
            items = [i for i in items if i.incident_id == incident_id]
        if session_id:
            items = [i for i in items if i.session_id == session_id]

        total = len(items)
        page = items[offset : offset + limit]
        return ApprovalListResponse(
            items=page,
            total=total,
            limit=limit,
            offset=offset,
            simulation=True,
        )

    def get_approval(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
    ) -> ApprovalRequest:
        self.manager.ensure_enabled()
        require_permission(reviewer, ApprovalPermission.READ)
        self.manager.sweep_expirations_and_escalations()
        return self.manager.repository.get(approval_id)

    async def approve(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        comment: str | None = None,
        expected_version: int | None = None,
        expected_fingerprint: str | None = None,
        simulate_execution_failure: bool = False,
    ) -> ApprovalDecisionResponse:
        self.manager.ensure_enabled()
        self.manager.decisions.apply_approve(
            approval_id=approval_id,
            reviewer=reviewer,
            comment=comment,
            expected_version=expected_version,
            expected_fingerprint=expected_fingerprint,
        )
        executed, sim_result = await self.manager.execute_approved(
            approval_id=approval_id,
            reviewer=reviewer,
            simulate_failure=simulate_execution_failure,
        )
        resumed = False
        graph = self._get_graph()
        if graph is not None and not self.manager.repository.is_resumed(approval_id):
            # Only resume if thread actually has an active interrupt snapshot
            try:
                snap = graph.get_state({"configurable": {"thread_id": executed.thread_id}})
                if snap and getattr(snap, "interrupts", None):
                    resumed = await self.manager.resumes.resume_langgraph_thread(
                        graph=graph,
                        approval=executed,
                        resume_payload={
                            "decision": "APPROVE",
                            "approval_id": approval_id,
                            "execution_status": sim_result.status.value,
                            "execution_result": sim_result.model_dump(mode="json"),
                        },
                    )
            except Exception:
                resumed = False

        self._sync_memory(executed)
        event_key = (
            "executed_simulation"
            if sim_result.status == ExecutionStatus.EXECUTED_SIMULATION
            else "execution_failed"
        )
        return ApprovalDecisionResponse(
            approval=executed,
            resumed_workflow=resumed,
            execution_status=sim_result.status,
            voice_message=get_voice_approval_message(executed.language, event_key),
            voice_language=executed.language,
            simulation=True,
        )

    async def reject(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        reason: str,
        expected_version: int | None = None,
    ) -> ApprovalDecisionResponse:
        self.manager.ensure_enabled()
        rejected = self.manager.decisions.apply_reject(
            approval_id=approval_id,
            reviewer=reviewer,
            reason=reason,
            expected_version=expected_version,
        )
        resumed = await self._try_resume_decision(rejected, "REJECT", reason)
        self._sync_memory(rejected)
        return ApprovalDecisionResponse(
            approval=rejected,
            resumed_workflow=resumed,
            execution_status=ExecutionStatus.BLOCKED,
            voice_message=get_voice_approval_message(rejected.language, "rejected"),
            voice_language=rejected.language,
            simulation=True,
        )

    async def request_revision(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        feedback: str,
        expected_version: int | None = None,
    ) -> ApprovalDecisionResponse:
        self.manager.ensure_enabled()
        revised = self.manager.decisions.apply_revision_request(
            approval_id=approval_id,
            reviewer=reviewer,
            feedback=feedback,
            expected_version=expected_version,
        )
        resumed = await self._try_resume_decision(revised, "REQUEST_REVISION", feedback)
        self._sync_memory(revised)
        return ApprovalDecisionResponse(
            approval=revised,
            resumed_workflow=resumed,
            execution_status=ExecutionStatus.NOT_STARTED,
            voice_message=get_voice_approval_message(revised.language, "revision_requested"),
            voice_language=revised.language,
            simulation=True,
        )

    async def cancel(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        reason: str,
    ) -> ApprovalDecisionResponse:
        self.manager.ensure_enabled()
        require_permission(reviewer, ApprovalPermission.REVIEW)
        cancelled = self.manager.decisions.apply_cancel(
            approval_id=approval_id,
            actor_reference=reviewer.reviewer_id,
            reason=reason,
        )
        self._sync_memory(cancelled)
        return ApprovalDecisionResponse(
            approval=cancelled,
            resumed_workflow=False,
            execution_status=ExecutionStatus.BLOCKED,
            voice_message=get_voice_approval_message(cancelled.language, "cancelled"),
            voice_language=cancelled.language,
            simulation=True,
        )

    def escalate(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        reason: str,
        target_role: ReviewerRole | None = None,
    ) -> tuple[ApprovalRequest, EscalationRecord]:
        self.manager.ensure_enabled()
        require_permission(reviewer, ApprovalPermission.ESCALATE)
        updated, rec = self.manager.escalate_approval(
            approval_id=approval_id,
            reviewer=reviewer,
            reason=reason,
            target_role=target_role,
        )
        self._sync_memory(updated)
        return updated, rec

    def timeline(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
    ) -> ApprovalTimelineResponse:
        self.manager.ensure_enabled()
        require_permission(reviewer, ApprovalPermission.READ)
        self.manager.repository.get(approval_id)
        return ApprovalTimelineResponse(
            approval_id=approval_id,
            events=self.manager.audit.list_for_approval(approval_id),
            escalations=self.manager.escalation.list_for_approval(approval_id),
            notifications=self.manager.notifications.list_for_approval(approval_id),
        )

    def statistics(self, *, reviewer: ReviewerPrincipal) -> ApprovalStatisticsResponse:
        self.manager.ensure_enabled()
        require_permission(reviewer, ApprovalPermission.READ)
        return ApprovalStatisticsResponse.model_validate(self.manager.statistics())

    async def _try_resume_decision(
        self,
        approval: ApprovalRequest,
        decision: str,
        reason: str,
    ) -> bool:
        graph = self._get_graph()
        if graph is None or self.manager.repository.is_resumed(approval.approval_id):
            return False
        try:
            snap = graph.get_state({"configurable": {"thread_id": approval.thread_id}})
            if snap and getattr(snap, "interrupts", None):
                return await self.manager.resumes.resume_langgraph_thread(
                    graph=graph,
                    approval=approval,
                    resume_payload={
                        "decision": decision,
                        "approval_id": approval.approval_id,
                        "reason": reason,
                    },
                )
        except Exception:
            return False
        return False


def build_approval_service(settings: Settings | None = None) -> ApprovalService:
    return ApprovalService(settings=settings or get_settings())


def get_approval_service(request: Request) -> ApprovalService:
    svc = getattr(request.app.state, "approval_service", None)
    if isinstance(svc, ApprovalService):
        return svc
    app_settings = getattr(request.app.state, "settings", None)
    created = build_approval_service(app_settings if isinstance(app_settings, Settings) else None)
    request.app.state.approval_service = created
    return created
