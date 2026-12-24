"""Reusable multi-tenant context, principal interfaces & PostgreSQL RLS helper.

No global mutable variable holds tenant state; context is carried explicitly per request.
"""

import uuid
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.models.organization import OrganizationStatus

SUPPORTED_LANGUAGES: frozenset[str] = frozenset({"en-IN", "ta-IN", "hi-IN", "kn-IN"})


@dataclass(frozen=True)
class AuthenticatedPrincipal:
    """Typed principal boundary prepared for Phase 3 Task 04 authentication.

    Protected routes remain closed by default until verified JWT/session auth exists.
    """

    user_id: uuid.UUID
    authorized_org_ids: frozenset[uuid.UUID]
    is_platform_admin: bool = False
    can_manage_org_status: bool = False


@dataclass(frozen=True)
class TenantContext:
    """Request-scoped tenant identity verified against authenticated principal membership."""

    organization_id: uuid.UUID
    principal: AuthenticatedPrincipal


def ensure_org_access(principal: AuthenticatedPrincipal, organization_id: uuid.UUID) -> None:
    """Fail closed if principal lacks access to the target organization."""
    if principal.is_platform_admin:
        return
    if organization_id not in principal.authorized_org_ids:
        raise AppAPIError(
            status_code=403,
            code="TENANT_ACCESS_DENIED",
            message="Caller does not have access to this organization.",
        )


def ensure_org_operational(status_value: str) -> None:
    """Restrict suspended or archived organizations from normal business operations."""
    if status_value in {
        OrganizationStatus.SUSPENDED.value,
        OrganizationStatus.ARCHIVED.value,
    }:
        raise AppAPIError(
            status_code=403,
            code="ORGANIZATION_RESTRICTED",
            message=f"Organization is {status_value} and restricted from normal operations.",
        )


async def apply_postgres_tenant_context(
    session: AsyncSession,
    organization_id: uuid.UUID,
) -> None:
    """Set transaction-local `app.current_org_id` for PostgreSQL RLS (no-op on SQLite).

    The third argument `true` guarantees scope is local to the active transaction so pooled
    connections cannot retain a previous tenant's context after commit/rollback.
    """
    bind = session.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        await session.execute(
            text("SELECT set_config('app.current_org_id', :org_id, true)"),
            {"org_id": str(organization_id)},
        )
