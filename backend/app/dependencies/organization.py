"""Closed-by-default authorization dependency boundary for Phase 3 Task 03.

Full JWT/session authentication arrives in Phase 3 Task 04. Until then, protected
organization routes fail closed with HTTP 401 and never trust arbitrary identity headers.
Automated tests override `get_current_principal` via FastAPI `dependency_overrides`.
"""

import uuid

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.core.tenancy import AuthenticatedPrincipal, TenantContext, ensure_org_access
from app.db.async_session import get_async_db
from app.services.organization_service import OrganizationService
from app.services.organization_settings_service import OrganizationSettingsService


async def get_current_principal() -> AuthenticatedPrincipal:
    """Fail closed until verified authentication is implemented in Phase 3 Task 04."""
    raise AppAPIError(
        status_code=401,
        code="AUTHENTICATION_REQUIRED",
        message="Authentication is required to access organization resources.",
    )


async def require_tenant_context(
    organization_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
) -> TenantContext:
    """Derive and verify TenantContext against principal's authorized organization list."""
    ensure_org_access(principal, organization_id)
    return TenantContext(organization_id=organization_id, principal=principal)


def get_organization_service(
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> OrganizationService:
    return OrganizationService(session)


def get_organization_settings_service(
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> OrganizationSettingsService:
    return OrganizationSettingsService(session)
