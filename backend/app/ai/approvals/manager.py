"""Unified ApprovalManager coordinating repository, policies, escalations & memory."""

from collections import Counter
from typing import Any

from app.ai.approvals.audit_service import ApprovalAuditService
from app.ai.approvals.decision_handler import ApprovalDecisionHandler
from app.ai.approvals.escalation_manager import EscalationManager
from app.ai.approvals.exceptions import ApprovalDisabledError
from app.ai.approvals.expiration_manager import ExpirationManager
from app.ai.approvals.interrupt_handler import ApprovalInterruptHandler
from app.ai.approvals.notification_service import ApprovalNotificationService
from app.ai.approvals.permissions import DevReviewerAuthManager
from app.ai.approvals.repository import InMemoryApprovalRepository
from app.ai.approvals.resume_handler import ApprovalResumeHandler
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalPriority,
    ApprovalRequest,
    EscalationRecord,
    EscalationStatus,
    ReviewerPrincipal,
    ReviewerRole,
    SimulatedExecutionResult,
)
from app.core.config import Settings


class ApprovalManager:
    """Single source of truth for Human-in-the-Loop approvals, expirations & escalations."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self.enabled = settings.HUMAN_APPROVAL_ENABLED
        self.auth = DevReviewerAuthManager(settings)
        self.repository = InMemoryApprovalRepository(
            max_pending_per_session=settings.APPROVAL_MAX_PENDING_PER_SESSION,
        )
        self.audit = ApprovalAuditService(
            enabled=settings.APPROVAL_AUDIT_ENABLED,
            max_events=settings.APPROVAL_MAX_AUDIT_EVENTS,
        )
        self.notifications = ApprovalNotificationService(
            max_notifications=settings.APPROVAL_MAX_NOTIFICATIONS,
        )
        self.expiration = ExpirationManager(
            audit_service=self.audit,
            notification_service=self.notifications,
        )
        self.escalation = EscalationManager(
            enabled=settings.APPROVAL_ESCALATION_ENABLED,
            escalate_after_seconds=settings.APPROVAL_ESCALATION_AFTER_SECONDS,
            audit_service=self.audit,
            notification_service=self.notifications,
        )
        self.decisions = ApprovalDecisionHandler(
            repository=self.repository,
            expiration_manager=self.expiration,
            audit_service=self.audit,
            notification_service=self.notifications,
            require_rejection_reason=settings.APPROVAL_REQUIRE_REJECTION_REASON,
            require_revision_reason=settings.APPROVAL_REQUIRE_REVISION_REASON,
        )
        self.interrupts = ApprovalInterruptHandler(
            repository=self.repository,
            audit_service=self.audit,
            notification_service=self.notifications,
            default_ttl_seconds=settings.APPROVAL_DEFAULT_TTL_SECONDS,
        )
        self.resumes = ApprovalResumeHandler(
            repository=self.repository,
            audit_service=self.audit,
            notification_service=self.notifications,
            execution_mode=settings.APPROVAL_EXECUTION_MODE,
            external_execution_enabled=settings.APPROVAL_EXTERNAL_EXECUTION_ENABLED,
            max_concurrent_executions=settings.APPROVAL_MAX_CONCURRENT_EXECUTIONS,
        )

    def ensure_enabled(self) -> None:
        if not self.enabled:
            raise ApprovalDisabledError()

    def sweep_expirations_and_escalations(self) -> None:
        """Expire overdue approvals and auto-escalate requests waiting past threshold."""
        for req in self.repository.list_all():
            if req.status in {
                ApprovalLifecycleStatus.PENDING,
                ApprovalLifecycleStatus.APPROVED,
            } and self.expiration.is_expired(req):
                lock = self.repository.get_approval_lock(req.approval_id)
                with lock:
                    current = self.repository.get(req.approval_id)
                    if current.status in {
                        ApprovalLifecycleStatus.PENDING,
                        ApprovalLifecycleStatus.APPROVED,
                    } and self.expiration.is_expired(current):
                        self.repository.save(self.expiration.mark_expired(current))
            elif req.status == ApprovalLifecycleStatus.PENDING:
                esc = self.escalation.check_and_escalate_waiting(req)
                if esc is not None:
                    lock = self.repository.get_approval_lock(req.approval_id)
                    with lock:
                        current = self.repository.get(req.approval_id)
                        if current.escalation_status != EscalationStatus.ESCALATED:
                            self.repository.save(
                                current.model_copy(
                                    update={
                                        "escalation_status": EscalationStatus.ESCALATED,
                                        "version": current.version + 1,
                                    }
                                )
                            )

    def expire_session_approvals(self, session_id: str) -> int:
        """Expire all pending approvals when their owning conversation session expires."""
        count = 0
        for req in self.repository.list_for_session(session_id):
            if req.status in {
                ApprovalLifecycleStatus.CREATED,
                ApprovalLifecycleStatus.PENDING,
            }:
                lock = self.repository.get_approval_lock(req.approval_id)
                with lock:
                    current = self.repository.get(req.approval_id)
                    if current.status in {
                        ApprovalLifecycleStatus.CREATED,
                        ApprovalLifecycleStatus.PENDING,
                    }:
                        self.repository.save(
                            self.expiration.mark_expired(
                                current,
                                reason="Owning conversation session expired or reset.",
                            )
                        )
                        count += 1
        return count

    def create_request(self, **kwargs: Any) -> tuple[ApprovalRequest, bool]:
        self.ensure_enabled()
        return self.interrupts.create_idempotent_request(**kwargs)

    def escalate_approval(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        reason: str,
        target_role: ReviewerRole | None = None,
    ) -> tuple[ApprovalRequest, EscalationRecord]:
        lock = self.repository.get_approval_lock(approval_id)
        with lock:
            req = self.repository.get(approval_id)
            eff_role = target_role or (
                ReviewerRole.ORGANIZATION_ADMIN
                if req.priority == ApprovalPriority.EMERGENCY
                else ReviewerRole.FLEET_OPERATIONS_MANAGER
            )
            record = self.escalation.create_escalation(
                reason=reason,
                priority=req.priority,
                target_role=eff_role,
                actor_reference=reviewer.reviewer_id,
                approval_id=approval_id,
                incident_id=req.incident_id,
                correlation_id=req.agent_run_id,
            )
            updated = req.model_copy(
                update={
                    "escalation_status": EscalationStatus.ESCALATED,
                    "version": req.version + 1,
                }
            )
            self.repository.save(updated)
            return updated, record

    async def execute_approved(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        simulate_failure: bool = False,
    ) -> tuple[ApprovalRequest, SimulatedExecutionResult]:
        return await self.resumes.execute_approved_simulation(
            approval_id=approval_id,
            reviewer=reviewer,
            simulate_failure=simulate_failure,
        )

    def statistics(self) -> dict[str, Any]:
        self.sweep_expirations_and_escalations()
        items = self.repository.list_all()
        status_counts = Counter(item.status for item in items)
        priority_counts = Counter(item.priority for item in items)
        escalated_count = sum(
            1 for item in items if item.escalation_status == EscalationStatus.ESCALATED
        )
        return {
            "total": len(items),
            "pending": status_counts[ApprovalLifecycleStatus.PENDING],
            "approved": status_counts[ApprovalLifecycleStatus.APPROVED],
            "rejected": status_counts[ApprovalLifecycleStatus.REJECTED],
            "revision_requested": status_counts[ApprovalLifecycleStatus.REVISION_REQUESTED],
            "expired": status_counts[ApprovalLifecycleStatus.EXPIRED],
            "cancelled": status_counts[ApprovalLifecycleStatus.CANCELLED],
            "invalidated": status_counts[ApprovalLifecycleStatus.INVALIDATED],
            "executing": status_counts[ApprovalLifecycleStatus.EXECUTING],
            "executed": status_counts[ApprovalLifecycleStatus.EXECUTED],
            "execution_failed": status_counts[ApprovalLifecycleStatus.EXECUTION_FAILED],
            "escalated": escalated_count,
            "by_status": dict(status_counts),
            "by_priority": dict(priority_counts),
            "simulation": True,
            "notifications_count": self.notifications.count,
            "audit_events_count": self.audit.count,
        }
