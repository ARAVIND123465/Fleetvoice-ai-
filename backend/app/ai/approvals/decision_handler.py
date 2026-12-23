"""Atomic reviewer decision handling (APPROVE, REJECT, REQUEST_REVISION, CANCEL)."""

import secrets
from datetime import UTC, datetime

from app.ai.approvals.audit_service import ApprovalAuditService
from app.ai.approvals.exceptions import ApprovalConflictError, ApprovalExpiredError
from app.ai.approvals.expiration_manager import ExpirationManager
from app.ai.approvals.notification_service import ApprovalNotificationService
from app.ai.approvals.permissions import require_permission
from app.ai.approvals.repository import InMemoryApprovalRepository
from app.ai.approvals.schemas import (
    ApprovalDecisionType,
    ApprovalLifecycleStatus,
    ApprovalPermission,
    ApprovalRequest,
    ReviewerPrincipal,
)
from app.ai.approvals.validator import (
    validate_reason_if_required,
    validate_transition,
    validate_version_and_fingerprint,
)


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


class ApprovalDecisionHandler:
    """Applies atomic, single-winner reviewer decisions under per-approval locks."""

    def __init__(
        self,
        *,
        repository: InMemoryApprovalRepository,
        expiration_manager: ExpirationManager,
        audit_service: ApprovalAuditService,
        notification_service: ApprovalNotificationService,
        require_rejection_reason: bool = True,
        require_revision_reason: bool = True,
    ) -> None:
        self._repo = repository
        self._expiration = expiration_manager
        self._audit = audit_service
        self._notifications = notification_service
        self._require_rejection_reason = require_rejection_reason
        self._require_revision_reason = require_revision_reason

    def apply_approve(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        comment: str | None = None,
        expected_version: int | None = None,
        expected_fingerprint: str | None = None,
    ) -> ApprovalRequest:
        lock = self._repo.get_approval_lock(approval_id)
        with lock:
            req = self._repo.get(approval_id)
            require_permission(reviewer, ApprovalPermission.REVIEW)
            require_permission(reviewer, req.required_permission)

            self._audit.record(
                event_type="reviewer_authorization_checked",
                actor_reference=reviewer.reviewer_id,
                approval_id=approval_id,
                action_id=req.action_id,
                correlation_id=req.agent_run_id,
                summary=(
                    f"Authorized role '{reviewer.role.value}' for {req.required_permission.value}."
                ),
            )

            if self._expiration.is_expired(req):
                expired = self._expiration.mark_expired(req)
                self._repo.save(expired)
                raise ApprovalExpiredError(f"Approval '{approval_id}' has expired.")

            validate_transition(req.status, ApprovalLifecycleStatus.APPROVED)
            validate_version_and_fingerprint(
                req,
                expected_version=expected_version,
                expected_fingerprint=expected_fingerprint,
            )

            prev = req.status
            updated = req.model_copy(
                update={
                    "status": ApprovalLifecycleStatus.APPROVED,
                    "decision": ApprovalDecisionType.APPROVE,
                    "decision_id": f"dec_{secrets.token_hex(6)}",
                    "decision_reason": (comment or "").strip() or None,
                    "reviewed_by": reviewer.reviewer_id,
                    "reviewed_by_role": reviewer.role,
                    "reviewed_at": _utc_now_iso(),
                    "version": req.version + 1,
                }
            )
            self._repo.save(updated)
            self._audit.record(
                event_type="approval_granted",
                actor_reference=reviewer.reviewer_id,
                approval_id=approval_id,
                action_id=req.action_id,
                previous_status=prev.value,
                updated_status=updated.status.value,
                correlation_id=req.agent_run_id,
                summary="Approved exact proposed action & parameters (not yet executed).",
            )
            self._notifications.notify(
                event_type="approval_granted",
                title=f"Approval granted: {approval_id}",
                message=f"{reviewer.display_name} approved {req.action_type} (simulation).",
                approval_id=approval_id,
                priority=req.priority,
            )
            return updated

    def apply_reject(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        reason: str,
        expected_version: int | None = None,
    ) -> ApprovalRequest:
        cleaned = validate_reason_if_required(
            reason,
            required=self._require_rejection_reason,
            label="Rejection",
        )
        lock = self._repo.get_approval_lock(approval_id)
        with lock:
            req = self._repo.get(approval_id)
            require_permission(reviewer, ApprovalPermission.REVIEW)

            if self._expiration.is_expired(req):
                expired = self._expiration.mark_expired(req)
                self._repo.save(expired)
                raise ApprovalExpiredError(f"Approval '{approval_id}' has expired.")

            validate_transition(req.status, ApprovalLifecycleStatus.REJECTED)
            validate_version_and_fingerprint(req, expected_version=expected_version)

            prev = req.status
            updated = req.model_copy(
                update={
                    "status": ApprovalLifecycleStatus.REJECTED,
                    "decision": ApprovalDecisionType.REJECT,
                    "decision_id": f"dec_{secrets.token_hex(6)}",
                    "decision_reason": cleaned,
                    "reviewed_by": reviewer.reviewer_id,
                    "reviewed_by_role": reviewer.role,
                    "reviewed_at": _utc_now_iso(),
                    "version": req.version + 1,
                }
            )
            self._repo.save(updated)
            self._audit.record(
                event_type="approval_rejected",
                actor_reference=reviewer.reviewer_id,
                approval_id=approval_id,
                action_id=req.action_id,
                previous_status=prev.value,
                updated_status=updated.status.value,
                correlation_id=req.agent_run_id,
                summary=f"Action rejected by reviewer: {cleaned[:200]}",
            )
            self._notifications.notify(
                event_type="approval_rejected",
                title=f"Approval rejected: {approval_id}",
                message=f"Rejected {req.action_type}: {cleaned[:180]}",
                approval_id=approval_id,
                priority=req.priority,
            )
            return updated

    def apply_revision_request(
        self,
        *,
        approval_id: str,
        reviewer: ReviewerPrincipal,
        feedback: str,
        expected_version: int | None = None,
    ) -> ApprovalRequest:
        cleaned = validate_reason_if_required(
            feedback,
            required=self._require_revision_reason,
            label="Revision",
        )
        lock = self._repo.get_approval_lock(approval_id)
        with lock:
            req = self._repo.get(approval_id)
            require_permission(reviewer, ApprovalPermission.REVIEW)

            if self._expiration.is_expired(req):
                expired = self._expiration.mark_expired(req)
                self._repo.save(expired)
                raise ApprovalExpiredError(f"Approval '{approval_id}' has expired.")

            validate_transition(req.status, ApprovalLifecycleStatus.REVISION_REQUESTED)
            validate_version_and_fingerprint(req, expected_version=expected_version)

            prev = req.status
            updated = req.model_copy(
                update={
                    "status": ApprovalLifecycleStatus.REVISION_REQUESTED,
                    "decision": ApprovalDecisionType.REQUEST_REVISION,
                    "decision_id": f"dec_{secrets.token_hex(6)}",
                    "decision_reason": cleaned,
                    "reviewed_by": reviewer.reviewer_id,
                    "reviewed_by_role": reviewer.role,
                    "reviewed_at": _utc_now_iso(),
                    "version": req.version + 1,
                }
            )
            self._repo.save(updated)
            self._audit.record(
                event_type="revision_requested",
                actor_reference=reviewer.reviewer_id,
                approval_id=approval_id,
                action_id=req.action_id,
                previous_status=prev.value,
                updated_status=updated.status.value,
                correlation_id=req.agent_run_id,
                summary=f"Revision requested; prior approval invalidated: {cleaned[:200]}",
            )
            self._notifications.notify(
                event_type="revision_requested",
                title=f"Revision requested: {approval_id}",
                message=f"Reviewer requested changes for {req.action_type}: {cleaned[:180]}",
                approval_id=approval_id,
                priority=req.priority,
            )
            return updated

    def apply_cancel(
        self,
        *,
        approval_id: str,
        actor_reference: str,
        reason: str = "Cancelled by authorized operator.",
    ) -> ApprovalRequest:
        lock = self._repo.get_approval_lock(approval_id)
        with lock:
            req = self._repo.get(approval_id)
            if req.status not in {
                ApprovalLifecycleStatus.CREATED,
                ApprovalLifecycleStatus.PENDING,
                ApprovalLifecycleStatus.APPROVED,
            }:
                raise ApprovalConflictError(
                    f"Cannot cancel approval in terminal status '{req.status.value}'."
                )
            prev = req.status
            updated = req.model_copy(
                update={
                    "status": ApprovalLifecycleStatus.CANCELLED,
                    "decision_reason": reason[:300],
                    "version": req.version + 1,
                }
            )
            self._repo.save(updated)
            self._audit.record(
                event_type="approval_cancelled",
                actor_reference=actor_reference,
                approval_id=approval_id,
                action_id=req.action_id,
                previous_status=prev.value,
                updated_status=updated.status.value,
                correlation_id=req.agent_run_id,
                summary=reason[:200],
            )
            return updated
