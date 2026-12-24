"""Typed async SQLAlchemy repository for Organization CRUD & tenant-scoped queries."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.tenancy import apply_postgres_tenant_context
from app.models.organization import Organization, OrganizationStatus


class OrganizationRepository:
    """Parameterized async data access layer for Organization entities."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_organization(self, organization: Organization) -> Organization:
        self._session.add(organization)
        await self._session.flush()
        await self._session.refresh(organization)
        return organization

    async def get_organization_by_id(
        self,
        organization_id: uuid.UUID,
        *,
        include_deleted: bool = False,
    ) -> Organization | None:
        stmt = select(Organization).where(Organization.id == organization_id)
        if not include_deleted:
            stmt = stmt.where(Organization.deleted_at.is_(None))
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_organization_by_slug(
        self,
        slug: str,
        *,
        include_deleted: bool = False,
    ) -> Organization | None:
        stmt = select(Organization).where(Organization.slug == slug.strip().lower())
        if not include_deleted:
            stmt = stmt.where(Organization.deleted_at.is_(None))
        result = await self._session.execute(stmt)
        return result.scalar_one_or_none()

    async def check_slug_availability(self, slug: str) -> bool:
        stmt = select(func.count(Organization.id)).where(Organization.slug == slug.strip().lower())
        result = await self._session.execute(stmt)
        return (result.scalar_one() or 0) == 0

    async def list_authorized_organizations(
        self,
        *,
        authorized_org_ids: frozenset[uuid.UUID] | None,
        status: OrganizationStatus | None = None,
        search: str | None = None,
        sort_desc: bool = True,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Organization], int]:
        """List organizations scoped strictly to authorized_org_ids (None = platform admin)."""
        if authorized_org_ids is not None and len(authorized_org_ids) == 0:
            return [], 0

        base = select(Organization).where(Organization.deleted_at.is_(None))
        count_stmt = select(func.count(Organization.id)).where(Organization.deleted_at.is_(None))

        if authorized_org_ids is not None:
            base = base.where(Organization.id.in_(list(authorized_org_ids)))
            count_stmt = count_stmt.where(Organization.id.in_(list(authorized_org_ids)))

        if status is not None:
            base = base.where(Organization.status == status.value)
            count_stmt = count_stmt.where(Organization.status == status.value)

        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            filt = or_(
                func.lower(Organization.name).like(term),
                func.lower(Organization.slug).like(term),
            )
            base = base.where(filt)
            count_stmt = count_stmt.where(filt)

        total = int((await self._session.execute(count_stmt)).scalar_one() or 0)
        order_col = Organization.created_at.desc() if sort_desc else Organization.created_at.asc()
        rows = (
            await self._session.execute(base.order_by(order_col).limit(limit).offset(offset))
        ).scalars()
        return list(rows), total

    async def update_organization(
        self,
        organization: Organization,
        updates: dict[str, object],
    ) -> Organization:
        await apply_postgres_tenant_context(self._session, organization.id)
        for key, value in updates.items():
            setattr(organization, key, value)
        organization.updated_at = datetime.now(UTC)
        await self._session.flush()
        await self._session.refresh(organization)
        return organization

    async def update_organization_status(
        self,
        organization: Organization,
        new_status: OrganizationStatus,
    ) -> Organization:
        organization.status = new_status.value
        organization.updated_at = datetime.now(UTC)
        await self._session.flush()
        await self._session.refresh(organization)
        return organization

    async def archive_organization(self, organization: Organization) -> Organization:
        now = datetime.now(UTC)
        organization.status = OrganizationStatus.ARCHIVED.value
        organization.deleted_at = now
        organization.updated_at = now
        await self._session.flush()
        await self._session.refresh(organization)
        return organization
