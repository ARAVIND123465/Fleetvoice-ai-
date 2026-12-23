"""Protected development endpoints for Human-in-the-Loop Approvals & Escalations."""

from fastapi import APIRouter, Depends, Header, Query

from app.ai.approvals.schemas import (
    ApprovalLifecycleStatus,
    ApprovalPriority,
    ApprovalRequest,
    EscalationRecord,
    ReviewerPrincipal,
)
from app.ai.approvals.service import ApprovalService, get_approval_service
from app.schemas.approval import (
    ApprovalApproveRequest,
    ApprovalCancelRequest,
    ApprovalDecisionResponse,
    ApprovalEscalateRequest,
    ApprovalListResponse,
    ApprovalRejectRequest,
    ApprovalRevisionRequest,
    ApprovalStatisticsResponse,
    ApprovalTimelineResponse,
    DevReviewerSessionRequest,
    DevReviewerSessionResponse,
    PublicApprovalPreviewResponse,
)
from app.schemas.common import ErrorEnvelope

router = APIRouter(prefix="/approvals", tags=["Human-in-the-Loop Approvals"])


def _require_reviewer(
    x_reviewer_token: str | None = Header(default=None, alias="X-Reviewer-Token"),
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ReviewerPrincipal:
    return service.verify_reviewer(x_reviewer_token)


# --- Static routes registered BEFORE /{approval_id} ---


@router.post(
    "/reviewer-session",
    response_model=DevReviewerSessionResponse,
    summary="Issue a short-lived development-only reviewer session token",
    responses={403: {"model": ErrorEnvelope, "description": "Disabled in production"}},
)
async def post_dev_reviewer_session(
    payload: DevReviewerSessionRequest,
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> DevReviewerSessionResponse:
    """Mint a server-signed dev reviewer credential (never trusts client role headers)."""
    return service.issue_dev_reviewer_session(payload)


@router.get(
    "/public-preview",
    response_model=PublicApprovalPreviewResponse,
    summary="Read-only fictional approval preview for public website visitors",
)
async def get_public_approval_preview() -> PublicApprovalPreviewResponse:
    """Provide a safe explanation of approval flows without exposing internal queues."""
    return PublicApprovalPreviewResponse(
        preview_only=True,
        can_approve=False,
        title="Simulated Roadside Recovery Dispatch",
        explanation=(
            "Public visitors cannot approve operational actions. Authorized dispatchers "
            "review recovery proposals before any simulated execution proceeds."
        ),
        required_role="dispatcher",
        sample_status="PENDING",
        extra={"simulation": True, "external_execution_enabled": False},
    )


@router.get(
    "/statistics",
    response_model=ApprovalStatisticsResponse,
    summary="Aggregate counts for approvals, escalations, notifications, and audit events",
)
async def get_approval_statistics(
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalStatisticsResponse:
    return service.statistics(reviewer=reviewer)


@router.get(
    "",
    response_model=ApprovalListResponse,
    summary="List approval requests with filtering and pagination",
)
async def list_approvals(
    status: ApprovalLifecycleStatus | None = Query(default=None),  # noqa: B008
    action_type: str | None = Query(default=None),
    priority: ApprovalPriority | None = Query(default=None),  # noqa: B008
    incident_id: str | None = Query(default=None),
    session_id: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalListResponse:
    return service.list_approvals(
        reviewer=reviewer,
        status=status,
        action_type=action_type,
        priority=priority,
        incident_id=incident_id,
        session_id=session_id,
        limit=limit,
        offset=offset,
    )


# --- Dynamic /{approval_id} routes ---


@router.get(
    "/{approval_id}",
    response_model=ApprovalRequest,
    summary="Inspect a specific approval request",
)
async def get_approval(
    approval_id: str,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalRequest:
    return service.get_approval(approval_id=approval_id, reviewer=reviewer)


@router.post(
    "/{approval_id}/approve",
    response_model=ApprovalDecisionResponse,
    summary="Approve an exact proposed action and execute strictly in simulation mode",
)
async def approve_request(
    approval_id: str,
    payload: ApprovalApproveRequest,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalDecisionResponse:
    return await service.approve(
        approval_id=approval_id,
        reviewer=reviewer,
        comment=payload.comment,
        expected_version=payload.expected_version,
        expected_fingerprint=payload.expected_fingerprint,
        simulate_execution_failure=payload.simulate_execution_failure,
    )


@router.post(
    "/{approval_id}/reject",
    response_model=ApprovalDecisionResponse,
    summary="Reject an approval request with mandatory operational reason",
)
async def reject_request(
    approval_id: str,
    payload: ApprovalRejectRequest,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalDecisionResponse:
    return await service.reject(
        approval_id=approval_id,
        reviewer=reviewer,
        reason=payload.reason,
        expected_version=payload.expected_version,
    )


@router.post(
    "/{approval_id}/request-revision",
    response_model=ApprovalDecisionResponse,
    summary="Request revisions and invalidate the previous approval request",
)
async def request_revision(
    approval_id: str,
    payload: ApprovalRevisionRequest,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalDecisionResponse:
    return await service.request_revision(
        approval_id=approval_id,
        reviewer=reviewer,
        feedback=payload.feedback,
        expected_version=payload.expected_version,
    )


@router.post(
    "/{approval_id}/cancel",
    response_model=ApprovalDecisionResponse,
    summary="Cancel a pending approval request",
)
async def cancel_request(
    approval_id: str,
    payload: ApprovalCancelRequest,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalDecisionResponse:
    return await service.cancel(
        approval_id=approval_id,
        reviewer=reviewer,
        reason=payload.reason,
    )


@router.post(
    "/{approval_id}/escalate",
    response_model=EscalationRecord,
    summary="Escalate an unresolved approval request without auto-authorizing it",
)
async def escalate_request(
    approval_id: str,
    payload: ApprovalEscalateRequest,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> EscalationRecord:
    _, record = service.escalate(
        approval_id=approval_id,
        reviewer=reviewer,
        reason=payload.reason,
        target_role=payload.target_role,
    )
    return record


@router.get(
    "/{approval_id}/timeline",
    response_model=ApprovalTimelineResponse,
    summary="Retrieve temporary in-memory audit events, escalations, and notifications",
)
async def get_approval_timeline(
    approval_id: str,
    reviewer: ReviewerPrincipal = Depends(_require_reviewer),  # noqa: B008
    service: ApprovalService = Depends(get_approval_service),  # noqa: B008
) -> ApprovalTimelineResponse:
    return service.timeline(approval_id=approval_id, reviewer=reviewer)
