"""Protected Organization management API endpoints (Phase 3, Task 03)."""

import uuid

from fastapi import APIRouter, Depends, Query, Response, status

from app.core.tenancy import AuthenticatedPrincipal
from app.dependencies.organization import get_current_principal, get_organization_service
from app.models.organization import OrganizationStatus
from app.schemas.organization import (
    OrganizationCreateRequest,
    OrganizationListResponse,
    OrganizationResponse,
    OrganizationStatusUpdateRequest,
    OrganizationUpdateRequest,
)
from app.services.organization_service import OrganizationService

router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.post(
    "",
    response_model=OrganizationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create an organization and default settings atomically",
)
async def create_organization(
    payload: OrganizationCreateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationService = Depends(get_organization_service),  # noqa: B008
) -> OrganizationResponse:
    org = await service.create_organization(payload, principal=principal)
    return OrganizationResponse.model_validate(org)


@router.get(
    "",
    response_model=OrganizationListResponse,
    summary="List organizations authorized for the current principal",
)
async def list_organizations(
    org_status: OrganizationStatus | None = Query(default=None, alias="status"),  # noqa: B008
    search: str | None = Query(default=None, max_length=120),
    sort_desc: bool = Query(default=True),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationService = Depends(get_organization_service),  # noqa: B008
) -> OrganizationListResponse:
    items, total = await service.list_organizations(
        principal=principal,
        status=org_status,
        search=search,
        sort_desc=sort_desc,
        limit=limit,
        offset=offset,
    )
    return OrganizationListResponse(
        items=[OrganizationResponse.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{organization_id}",
    response_model=OrganizationResponse,
    summary="Retrieve an authorized organization profile",
)
async def get_organization(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationService = Depends(get_organization_service),  # noqa: B008
) -> OrganizationResponse:
    org = await service.get_organization(organization_id, principal=principal)
    return OrganizationResponse.model_validate(org)


@router.patch(
    "/{organization_id}",
    response_model=OrganizationResponse,
    summary="Update allowed organization profile fields",
)
async def update_organization(
    organization_id: uuid.UUID,
    payload: OrganizationUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationService = Depends(get_organization_service),  # noqa: B008
) -> OrganizationResponse:
    org = await service.update_organization(organization_id, payload, principal=principal)
    return OrganizationResponse.model_validate(org)


@router.patch(
    "/{organization_id}/status",
    response_model=OrganizationResponse,
    summary="Update organization lifecycle status (privileged)",
)
async def update_organization_status(
    organization_id: uuid.UUID,
    payload: OrganizationStatusUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationService = Depends(get_organization_service),  # noqa: B008
) -> OrganizationResponse:
    org = await service.update_status(
        organization_id,
        payload.status,
        principal=principal,
    )
    return OrganizationResponse.model_validate(org)


@router.delete(
    "/{organization_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Soft-delete (archive) an authorized organization",
)
async def delete_organization(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationService = Depends(get_organization_service),  # noqa: B008
) -> Response:
    await service.archive_organization(organization_id, principal=principal)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
