"""Business service layer for Organization lifecycle, provisioning & tenant guards."""

import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.core.tenancy import (
    AuthenticatedPrincipal,
    ensure_org_access,
    ensure_org_operational,
)
from app.models.organization import Organization, OrganizationStatus
from app.repositories.organization_repository import OrganizationRepository
from app.repositories.organization_settings_repository import OrganizationSettingsRepository
from app.schemas.organization import (
    OrganizationCreateRequest,
    OrganizationUpdateRequest,
    normalize_slug,
)

# Valid directed lifecycle transitions
ALLOWED_ORG_STATUS_TRANSITIONS: dict[OrganizationStatus, frozenset[OrganizationStatus]] = {
    OrganizationStatus.ACTIVE: frozenset(
        {
            OrganizationStatus.INACTIVE,
            OrganizationStatus.SUSPENDED,
            OrganizationStatus.ARCHIVED,
        }
    ),
    OrganizationStatus.INACTIVE: frozenset(
        {
            OrganizationStatus.ACTIVE,
            OrganizationStatus.SUSPENDED,
            OrganizationStatus.ARCHIVED,
        }
    ),
    OrganizationStatus.SUSPENDED: frozenset(
        {
            OrganizationStatus.ACTIVE,
            OrganizationStatus.ARCHIVED,
        }
    ),
    OrganizationStatus.ARCHIVED: frozenset(),
}


class OrganizationService:
    """Transactional organization management with strict lifecycle & tenant isolation."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._org_repo = OrganizationRepository(session)
        self._settings_repo = OrganizationSettingsRepository(session)

    async def create_organization(
        self,
        payload: OrganizationCreateRequest,
        *,
        principal: AuthenticatedPrincipal,
    ) -> Organization:
        if not principal.is_platform_admin:
            raise AppAPIError(
                status_code=403,
                code="FORBIDDEN",
                message="Only authorized provisioning principals can create organizations.",
            )

        slug = payload.slug or normalize_slug(payload.name)
        if not slug:
            raise AppAPIError(
                status_code=422,
                code="VALIDATION_ERROR",
                message="Could not generate a valid slug from organization name.",
            )

        available = await self._org_repo.check_slug_availability(slug)
        if not available:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_SLUG",
                message=f"Organization slug '{slug}' is already in use.",
            )

        org = Organization(
            name=payload.name,
            slug=slug,
            legal_name=payload.legal_name,
            business_type=payload.business_type,
            business_email=str(payload.business_email) if payload.business_email else None,
            business_phone=payload.business_phone,
            website=payload.website,
            logo_url=payload.logo_url,
            address_line_1=payload.address_line_1,
            address_line_2=payload.address_line_2,
            city=payload.city,
            state=payload.state,
            country_code=payload.country_code,
            postal_code=payload.postal_code,
            timezone=payload.timezone,
            default_language=payload.default_language,
            status=OrganizationStatus.ACTIVE.value,
        )
        try:
            created = await self._org_repo.create_organization(org)
            await self._settings_repo.create_default_settings(
                organization_id=created.id,
                default_language=created.default_language,
                country_code=created.country_code,
            )
            await self._session.commit()
            await self._session.refresh(created)
            return created
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_SLUG",
                message="Organization slug conflicts with an existing record.",
            ) from exc
        except Exception:
            await self._session.rollback()
            raise

    async def list_organizations(
        self,
        *,
        principal: AuthenticatedPrincipal,
        status: OrganizationStatus | None = None,
        search: str | None = None,
        sort_desc: bool = True,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Organization], int]:
        scope_ids = None if principal.is_platform_admin else principal.authorized_org_ids
        return await self._org_repo.list_authorized_organizations(
            authorized_org_ids=scope_ids,
            status=status,
            search=search,
            sort_desc=sort_desc,
            limit=limit,
            offset=offset,
        )

    async def get_organization(
        self,
        organization_id: uuid.UUID,
        *,
        principal: AuthenticatedPrincipal,
    ) -> Organization:
        ensure_org_access(principal, organization_id)
        org = await self._org_repo.get_organization_by_id(organization_id)
        if org is None:
            raise AppAPIError(
                status_code=404,
                code="ORGANIZATION_NOT_FOUND",
                message="Organization not found.",
            )
        return org

    async def update_organization(
        self,
        organization_id: uuid.UUID,
        payload: OrganizationUpdateRequest,
        *,
        principal: AuthenticatedPrincipal,
    ) -> Organization:
        org = await self.get_organization(organization_id, principal=principal)
        ensure_org_operational(org.status)
        updates = payload.model_dump(exclude_unset=True)
        if "business_email" in updates and updates["business_email"] is not None:
            updates["business_email"] = str(updates["business_email"])
        if "onboarding_status" in updates and updates["onboarding_status"] is not None:
            updates["onboarding_status"] = updates["onboarding_status"].value
        if not updates:
            return org
        updated = await self._org_repo.update_organization(org, updates)
        await self._session.commit()
        return updated

    async def update_status(
        self,
        organization_id: uuid.UUID,
        new_status: OrganizationStatus,
        *,
        principal: AuthenticatedPrincipal,
    ) -> Organization:
        if not (principal.is_platform_admin or principal.can_manage_org_status):
            raise AppAPIError(
                status_code=403,
                code="FORBIDDEN",
                message="Privileged access is required to change organization status.",
            )
        org = await self._org_repo.get_organization_by_id(organization_id)
        if org is None:
            raise AppAPIError(
                status_code=404,
                code="ORGANIZATION_NOT_FOUND",
                message="Organization not found.",
            )
        current = OrganizationStatus(org.status)
        if current == OrganizationStatus.SUSPENDED and not principal.is_platform_admin:
            raise AppAPIError(
                status_code=403,
                code="FORBIDDEN",
                message="Ordinary organization users cannot reactivate a suspended organization.",
            )
        allowed = ALLOWED_ORG_STATUS_TRANSITIONS.get(current, frozenset())
        if new_status not in allowed:
            raise AppAPIError(
                status_code=400,
                code="INVALID_STATUS_TRANSITION",
                message=(
                    f"Cannot transition organization from {current.value} to {new_status.value}."
                ),
            )
        updated = await self._org_repo.update_organization_status(org, new_status)
        await self._session.commit()
        return updated

    async def archive_organization(
        self,
        organization_id: uuid.UUID,
        *,
        principal: AuthenticatedPrincipal,
    ) -> None:
        if not (principal.is_platform_admin or principal.can_manage_org_status):
            raise AppAPIError(
                status_code=403,
                code="FORBIDDEN",
                message="Insufficient permission to archive organization.",
            )
        ensure_org_access(principal, organization_id)
        org = await self._org_repo.get_organization_by_id(organization_id)
        if org is None:
            raise AppAPIError(
                status_code=404,
                code="ORGANIZATION_NOT_FOUND",
                message="Organization not found.",
            )
        await self._org_repo.archive_organization(org)
        await self._session.commit()
