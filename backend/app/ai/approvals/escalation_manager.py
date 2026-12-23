"""Escalation management for overdue, high-priority, rejected, or blocked approvals."""

import secrets
import threading
import time
from datetime import UTC, datetime

from app.ai.approvals.audit_service import ApprovalAuditService
from app.ai.approvals.notification_service import ApprovalNotificationService
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalPriority,
    ApprovalRequest,
    EscalationRecord,
    EscalationStatus,
    ReviewerRole,
)


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


class EscalationManager:
    """Evaluates escalation rules and creates structured escalation records.

    Escalating an approval NEVER automatically authorizes the underlying action.
    """

    def __init__(
        self,
        *,
        enabled: bool = True,
        escalate_after_seconds: int = 300,
        audit_service: ApprovalAuditService,
        notification_service: ApprovalNotificationService,
    ) -> None:
        self._enabled = enabled
        self._escalate_after_seconds = escalate_after_seconds
        self._audit = audit_service
        self._notifications = notification_service
        self._records: dict[str, EscalationRecord] = {}
        self._lock = threading.Lock()

    def create_escalation(
        self,
        *,
        reason: str,
        priority: ApprovalPriority,
        target_role: ReviewerRole,
        actor_reference: str,
        approval_id: str | None = None,
        incident_id: str | None = None,
        correlation_id: str | None = None,
    ) -> EscalationRecord:
        record = EscalationRecord(
            escalation_id=f"esc_{secrets.token_hex(6)}",
            incident_id=incident_id,
            approval_id=approval_id,
            reason=reason[:400],
            priority=priority,
            target_role=target_role,
            created_at=_utc_now_iso(),
            status="open",
            simulation=True,
        )
        with self._lock:
            self._records[record.escalation_id] = record

        self._audit.record(
            event_type="escalation_created",
            actor_reference=actor_reference,
            approval_id=approval_id,
            correlation_id=correlation_id or record.escalation_id,
            summary=(
                f"Escalated to {target_role.value} (simulated): {reason[:200]}. "
                "No real human contacted and action NOT auto-approved."
            ),
        )
        self._notifications.notify(
            event_type="escalation_created",
            title=f"Escalation created ({priority.value})",
            message=(f"Escalated to {target_role.value} (simulated): {reason[:200]}"),
            approval_id=approval_id,
            escalation_id=record.escalation_id,
            priority=priority,
        )
        return record

    def check_and_escalate_waiting(
        self,
        req: ApprovalRequest,
        *,
        now_epoch: int | None = None,
    ) -> EscalationRecord | None:
        """Auto-escalate pending requests waiting past configured threshold."""
        if not self._enabled:
            return None
        if req.status != ApprovalLifecycleStatus.PENDING:
            return None
        if req.escalation_status == EscalationStatus.ESCALATED:
            return None

        now = now_epoch if now_epoch is not None else int(time.time())
        waited = now - req.created_at_epoch
        if waited < self._escalate_after_seconds:
            return None

        target_role = (
            ReviewerRole.ORGANIZATION_ADMIN
            if req.priority == ApprovalPriority.EMERGENCY
            else ReviewerRole.FLEET_OPERATIONS_MANAGER
        )
        return self.create_escalation(
            reason=(
                f"Approval {req.approval_id} waited {waited}s "
                f"(threshold {self._escalate_after_seconds}s)."
            ),
            priority=req.priority,
            target_role=target_role,
            actor_reference="system_escalation_policy",
            approval_id=req.approval_id,
            incident_id=req.incident_id,
            correlation_id=req.agent_run_id,
        )

    def list_for_approval(self, approval_id: str) -> list[EscalationRecord]:
        with self._lock:
            return [r for r in self._records.values() if r.approval_id == approval_id]

    def list_all(self) -> list[EscalationRecord]:
        with self._lock:
            return list(self._records.values())
