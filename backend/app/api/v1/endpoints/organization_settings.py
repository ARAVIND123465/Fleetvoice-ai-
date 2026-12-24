"""Protected tenant-scoped OrganizationSettings endpoints."""

import uuid

from fastapi import APIRouter, Depends

from app.core.tenancy import AuthenticatedPrincipal
from app.dependencies.organization import (
    get_current_principal,
    get_organization_settings_service,
)
from app.schemas.organization_settings import (
    OrganizationSettingsResponse,
    OrganizationSettingsUpdateRequest,
)
from app.services.organization_settings_service import OrganizationSettingsService

router = APIRouter(prefix="/organizations", tags=["Organization Settings"])


@router.get(
    "/{organization_id}/settings",
    response_model=OrganizationSettingsResponse,
    summary="Retrieve tenant-scoped organization settings",
)
async def get_organization_settings(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationSettingsService = Depends(get_organization_settings_service),  # noqa: B008
) -> OrganizationSettingsResponse:
    settings = await service.get_settings(organization_id, principal=principal)
    return OrganizationSettingsResponse.model_validate(settings)


@router.patch(
    "/{organization_id}/settings",
    response_model=OrganizationSettingsResponse,
    summary="Update permitted organization settings",
)
async def update_organization_settings(
    organization_id: uuid.UUID,
    payload: OrganizationSettingsUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    service: OrganizationSettingsService = Depends(get_organization_settings_service),  # noqa: B008
) -> OrganizationSettingsResponse:
    settings = await service.update_settings(organization_id, payload, principal=principal)
    return OrganizationSettingsResponse.model_validate(settings)
