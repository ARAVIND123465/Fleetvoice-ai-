"""Tests for Organization CRUD, validation, lifecycle & closed-by-default auth boundary."""

import asyncio
import uuid

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings
from app.core.tenancy import AuthenticatedPrincipal
from app.db.base import Base
from app.dependencies.organization import (
    get_current_principal,
    get_organization_service,
    get_organization_settings_service,
)
from app.main import create_app
from app.services.organization_service import OrganizationService
from app.services.organization_settings_service import OrganizationSettingsService


def _make_test_env(principal: AuthenticatedPrincipal | None):
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")

    async def _init() -> None:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    asyncio.run(_init())
    factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        autoflush=False,
        expire_on_commit=False,
    )

    app = create_app(
        Settings(_env_file=None, APP_ENV="test", DATABASE_ENABLED=False)  # type: ignore[call-arg]
    )

    async def _override_org_svc():
        async with factory() as session:
            yield OrganizationService(session)

    async def _override_settings_svc():
        async with factory() as session:
            yield OrganizationSettingsService(session)

    app.dependency_overrides[get_organization_service] = _override_org_svc
    app.dependency_overrides[get_organization_settings_service] = _override_settings_svc
    if principal is not None:
        app.dependency_overrides[get_current_principal] = lambda: principal

    return app, engine


def test_routes_fail_closed_without_authentication() -> None:
    app, engine = _make_test_env(principal=None)
    client = TestClient(app)
    assert client.get("/api/v1/organizations").status_code == 401
    assert (
        client.post("/api/v1/organizations", json={"name": "Sample Fleet Logistics"}).status_code
        == 401
    )
    asyncio.run(engine.dispose())


def test_create_list_update_suspend_and_archive_organization() -> None:
    admin = AuthenticatedPrincipal(
        user_id=uuid.uuid4(),
        authorized_org_ids=frozenset(),
        is_platform_admin=True,
        can_manage_org_status=True,
    )
    app, engine = _make_test_env(principal=admin)
    client = TestClient(app)

    create_payload = {
        "name": "Sample Fleet Logistics",
        "slug": "sample-fleet-logistics",
        "business_type": "transportation",
        "business_email": "operations@example.com",
        "city": "Coimbatore",
        "state": "Tamil Nadu",
        "country_code": "IN",
        "timezone": "Asia/Kolkata",
        "default_language": "ta-IN",
    }
    created = client.post("/api/v1/organizations", json=create_payload)
    assert created.status_code == 201, created.text
    org_id = created.json()["id"]
    assert created.json()["slug"] == "sample-fleet-logistics"
    assert created.json()["status"] == "ACTIVE"

    # Duplicate slug rejected with 409
    dup = client.post("/api/v1/organizations", json=create_payload)
    assert dup.status_code == 409

    # Reject privileged field in create payload (extra="forbid")
    bad_extra = client.post(
        "/api/v1/organizations",
        json={"name": "Extra Test", "status": "SUSPENDED"},
    )
    assert bad_extra.status_code == 422

    # Invalid timezone rejected
    bad_tz = client.post(
        "/api/v1/organizations",
        json={"name": "Bad TZ Co", "timezone": "Mars/Olympus"},
    )
    assert bad_tz.status_code == 422

    # Search & pagination
    listed = client.get("/api/v1/organizations?search=sample&limit=10&offset=0")
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["id"] == org_id

    # Update allowed profile fields
    patched = client.patch(
        f"/api/v1/organizations/{org_id}",
        json={"city": "Salem", "onboarding_status": "IN_PROGRESS"},
    )
    assert patched.status_code == 200
    assert patched.json()["city"] == "Salem"
    assert patched.json()["onboarding_status"] == "IN_PROGRESS"

    # Suspend blocks ordinary profile update
    susp = client.patch(
        f"/api/v1/organizations/{org_id}/status",
        json={"status": "SUSPENDED", "reason": "Billing hold"},
    )
    assert susp.status_code == 200
    assert susp.json()["status"] == "SUSPENDED"

    blocked_update = client.patch(f"/api/v1/organizations/{org_id}", json={"city": "Chennai"})
    assert blocked_update.status_code == 403

    # Soft delete returns 204 and hides from normal list
    deleted = client.delete(f"/api/v1/organizations/{org_id}")
    assert deleted.status_code == 204
    after = client.get("/api/v1/organizations")
    assert after.json()["total"] == 0

    asyncio.run(engine.dispose())
