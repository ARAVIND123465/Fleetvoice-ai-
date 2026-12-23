"""Idempotent LangGraph interrupt payload creation & node-replay-safe helper."""

import secrets
import time
from datetime import UTC, datetime
from typing import Any

from langgraph.types import interrupt

from app.ai.approvals.audit_service import ApprovalAuditService
from app.ai.approvals.notification_service import ApprovalNotificationService
from app.ai.approvals.policies import evaluate_action_policy
from app.ai.approvals.repository import InMemoryApprovalRepository
from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalPriority,
    ApprovalRequest,
)
from app.ai.approvals.validator import compute_action_fingerprint


def _iso_from_epoch(epoch: int) -> str:
    return datetime.fromtimestamp(epoch, tz=UTC).isoformat().replace("+00:00", "Z")


class ApprovalInterruptHandler:
    """Creates idempotent ApprovalRequests before invoking LangGraph `interrupt()`."""

    def __init__(
        self,
        *,
        repository: InMemoryApprovalRepository,
        audit_service: ApprovalAuditService,
        notification_service: ApprovalNotificationService,
        default_ttl_seconds: int = 900,
    ) -> None:
        self._repo = repository
        self._audit = audit_service
        self._notifications = notification_service
        self._default_ttl_seconds = default_ttl_seconds

    def create_idempotent_request(
        self,
        *,
        session_id: str,
        thread_id: str,
        agent_run_id: str,
        action_id: str,
        action_type: str,
        action_description: str,
        validated_parameters: dict[str, Any],
        plan_id: str | None = None,
        plan_version: int = 1,
        incident_id: str | None = None,
        incident_version: int = 1,
        workflow: str = "breakdown",
        language: str = "en-IN",
        priority: ApprovalPriority = ApprovalPriority.MEDIUM,
        estimated_cost: float | None = None,
        safety_confirmed: bool = False,
        requested_by: str = "fleetvoice_agent",
        ttl_seconds: int | None = None,
    ) -> tuple[ApprovalRequest, bool]:
        """Create or return an existing ApprovalRequest safely on node replay."""
        eff_plan_id = plan_id or f"pln_{agent_run_id}"
        policy = evaluate_action_policy(
            action_type=action_type,
            estimated_cost=estimated_cost,
            incident_priority=priority,
            execution_mode="simulation",
        )
        fingerprint = compute_action_fingerprint(
            action_id=action_id,
            action_type=action_type,
            validated_parameters=validated_parameters,
            plan_id=eff_plan_id,
            plan_version=plan_version,
            incident_version=incident_version,
            workflow=workflow,
        )
        idempotency_key = f"{session_id}:{eff_plan_id}:v{plan_version}:{action_id}:{fingerprint}"

        now = int(time.time())
        exp = now + (ttl_seconds or self._default_ttl_seconds)

        candidate = ApprovalRequest(
            approval_id=f"apr_{secrets.token_hex(6)}",
            session_id=session_id,
            thread_id=thread_id,
            agent_run_id=agent_run_id,
            incident_id=incident_id,
            action_id=action_id,
            plan_id=eff_plan_id,
            plan_version=plan_version,
            incident_version=incident_version,
            action_type=action_type.upper(),
            action_description=action_description[:300],
            validated_parameters=dict(validated_parameters),
            action_fingerprint=fingerprint,
            idempotency_key=idempotency_key,
            expected_impact=policy.expected_impact,
            estimated_cost=estimated_cost,
            required_permission=policy.required_permission,
            required_approver_role=policy.required_approver_role,
            priority=policy.priority,
            status=ApprovalLifecycleStatus.PENDING,
            requested_by=requested_by,
            created_at=_iso_from_epoch(now),
            created_at_epoch=now,
            expires_at=_iso_from_epoch(exp),
            expires_at_epoch=exp,
            workflow=workflow,
            language=language,
            safety_confirmed=safety_confirmed,
            simulation=True,
            version=1,
        )

        stored, created = self._repo.create_or_get(candidate)
        if created:
            self._audit.record(
                event_type="approval_requested",
                actor_reference=requested_by,
                approval_id=stored.approval_id,
                action_id=stored.action_id,
                previous_status=ApprovalLifecycleStatus.CREATED.value,
                updated_status=ApprovalLifecycleStatus.PENDING.value,
                correlation_id=agent_run_id,
                summary=f"Created approval for {stored.action_type} ({policy.reason})",
            )
            self._notifications.notify(
                event_type="new_approval_request",
                title=f"Approval required: {stored.action_type}",
                message=(
                    f"{stored.action_description} (Required role: "
                    f"{stored.required_approver_role.value}, simulated)."
                ),
                approval_id=stored.approval_id,
                priority=stored.priority,
            )
        return stored, created

    def pause_with_interrupt(self, approval: ApprovalRequest) -> Any:
        """Pause LangGraph execution via official `langgraph.types.interrupt()`."""
        payload = {
            "type": "human_approval_required",
            "approval_id": approval.approval_id,
            "action_id": approval.action_id,
            "action_type": approval.action_type,
            "plan_id": approval.plan_id,
            "plan_version": approval.plan_version,
            "required_permission": approval.required_permission.value,
            "required_approver_role": approval.required_approver_role.value,
            "action_fingerprint": approval.action_fingerprint,
            "expires_at": approval.expires_at,
            "simulation": True,
        }
        self._audit.record(
            event_type="workflow_interrupted",
            actor_reference="langgraph_approval_gate",
            approval_id=approval.approval_id,
            action_id=approval.action_id,
            previous_status=ApprovalLifecycleStatus.PENDING.value,
            updated_status=ApprovalLifecycleStatus.PENDING.value,
            correlation_id=approval.agent_run_id,
            summary="LangGraph execution paused awaiting authorized human review.",
        )
        return interrupt(payload)
