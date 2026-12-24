"""Business service layer for tenant-scoped OrganizationSettings management."""

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.core.tenancy import (
    AuthenticatedPrincipal,
    ensure_org_access,
    ensure_org_operational,
)
from app.models.organization_settings import OrganizationSettings
from app.repositories.organization_repository import OrganizationRepository
from app.repositories.organization_settings_repository import OrganizationSettingsRepository
from app.schemas.organization_settings import OrganizationSettingsUpdateRequest


class OrganizationSettingsService:
    """Enforces tenant authorization, operational status, and language consistency."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._org_repo = OrganizationRepository(session)
        self._settings_repo = OrganizationSettingsRepository(session)

    async def get_settings(
        self,
        organization_id: uuid.UUID,
        *,
        principal: AuthenticatedPrincipal,
    ) -> OrganizationSettings:
        ensure_org_access(principal, organization_id)
        org = await self._org_repo.get_organization_by_id(organization_id)
        if org is None:
            raise AppAPIError(
                status_code=404,
                code="ORGANIZATION_NOT_FOUND",
                message="Organization not found.",
            )
        settings = await self._settings_repo.get_by_organization_id(organization_id)
        if settings is None:
            raise AppAPIError(
                status_code=404,
                code="SETTINGS_NOT_FOUND",
                message="Organization settings not found.",
            )
        return settings

    async def update_settings(
        self,
        organization_id: uuid.UUID,
        payload: OrganizationSettingsUpdateRequest,
        *,
        principal: AuthenticatedPrincipal,
    ) -> OrganizationSettings:
        ensure_org_access(principal, organization_id)
        org = await self._org_repo.get_organization_by_id(organization_id)
        if org is None:
            raise AppAPIError(
                status_code=404,
                code="ORGANIZATION_NOT_FOUND",
                message="Organization not found.",
            )
        ensure_org_operational(org.status)

        settings = await self._settings_repo.get_by_organization_id(organization_id)
        if settings is None:
            raise AppAPIError(
                status_code=404,
                code="SETTINGS_NOT_FOUND",
                message="Organization settings not found.",
            )

        updates = payload.model_dump(exclude_unset=True)
        eff_preferred = list(updates.get("preferred_languages", settings.preferred_languages))
        eff_default = str(updates.get("default_voice_language", settings.default_voice_language))
        if eff_default not in eff_preferred:
            raise AppAPIError(
                status_code=422,
                code="INVALID_DEFAULT_LANGUAGE",
                message="default_voice_language must belong to preferred_languages.",
            )

        if not updates:
            return settings
        updated = await self._settings_repo.update_settings(settings, updates)
        await self._session.commit()
        return updated
