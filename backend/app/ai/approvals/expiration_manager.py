"""Server-timestamp expiration sweep for pending approval requests."""

import time

from app.ai.approvals.audit_service import ApprovalAuditService
from app.ai.approvals.notification_service import ApprovalNotificationService
from app.ai.approvals.schemas import ApprovalLifecycleStatus, ApprovalRequest


class ExpirationManager:
    """Marks overdue pending/approved-unexecuted approvals EXPIRED using server timestamps."""

    def __init__(
        self,
        *,
        audit_service: ApprovalAuditService,
        notification_service: ApprovalNotificationService,
    ) -> None:
        self._audit = audit_service
        self._notifications = notification_service

    def is_expired(self, req: ApprovalRequest, *, now_epoch: int | None = None) -> bool:
        now = now_epoch if now_epoch is not None else int(time.time())
        return now >= req.expires_at_epoch

    def mark_expired(
        self,
        req: ApprovalRequest,
        *,
        reason: str = "Approval request TTL elapsed before completion.",
    ) -> ApprovalRequest:
        prev = req.status
        updated = req.model_copy(
            update={
                "status": ApprovalLifecycleStatus.EXPIRED,
                "version": req.version + 1,
            }
        )
        self._audit.record(
            event_type="approval_expired",
            actor_reference="system_expiration_manager",
            approval_id=req.approval_id,
            action_id=req.action_id,
            previous_status=prev.value,
            updated_status=ApprovalLifecycleStatus.EXPIRED.value,
            correlation_id=req.agent_run_id,
            summary=reason,
        )
        self._notifications.notify(
            event_type="approval_expired",
            title=f"Approval expired: {req.approval_id}",
            message=reason,
            approval_id=req.approval_id,
            priority=req.priority,
        )
        return updated
