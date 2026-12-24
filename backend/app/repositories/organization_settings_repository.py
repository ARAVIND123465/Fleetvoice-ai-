"""Tenant-scoped async SQLAlchemy repository for OrganizationSettings."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.tenancy import apply_postgres_tenant_context
from app.models.organization_settings import OrganizationSettings


class OrganizationSettingsRepository:
    """Every query enforces explicit organization_id scoping + PostgreSQL RLS context."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_default_settings(
        self,
        *,
        organization_id: uuid.UUID,
        default_language: str,
        country_code: str,
    ) -> OrganizationSettings:
        await apply_postgres_tenant_context(self._session, organization_id)
        settings = OrganizationSettings(
            organization_id=organization_id,
            preferred_languages=[default_language],
            default_voice_language=default_language,
            default_country_code=country_code,
            call_recording_enabled=False,
            human_approval_required=True,
        )
        self._session.add(settings)
        await self._session.flush()
        await self._session.refresh(settings)
        return settings

    async def get_by_organization_id(
        self,
        organization_id: uuid.UUID,
    ) -> OrganizationSettings | None:
        await apply_postgres_tenant_context(self._session, organization_id)
        stmt = select(OrganizationSettings).where(
            OrganizationSettings.organization_id == organization_id
        )
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def update_settings(
        self,
        settings: OrganizationSettings,
        updates: dict[str, object],
    ) -> OrganizationSettings:
        await apply_postgres_tenant_context(self._session, settings.organization_id)
        for key, value in updates.items():
            setattr(settings, key, value)
        settings.updated_at = datetime.now(UTC)
        await self._session.flush()
        await self._session.refresh(settings)
        return settings
