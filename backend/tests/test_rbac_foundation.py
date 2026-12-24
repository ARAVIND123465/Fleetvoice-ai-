"""Comprehensive tests for Phase 3 Task 04: Users, Memberships, Roles, Permissions & RBAC."""

import asyncio
import uuid

from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings
from app.core.rbac import seed_default_org_roles, seed_permission_catalog
from app.core.tenancy import AuthenticatedPrincipal
from app.db.async_session import get_async_db
from app.db.base import Base
from app.dependencies.organization import get_current_principal
from app.main import create_app
from app.models.organization import Organization
from app.models.user import UserStatus
from app.schemas.user import UserCreateRequest
from app.services.authorization_service import AuthorizationService


def _setup_rbac_db():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        autoflush=False,
        expire_on_commit=False,
    )

    async def _init() -> dict:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with factory() as session:
            await seed_permission_catalog(session)
            org_a = Organization(name="Company A", slug="company-a")
            org_b = Organization(name="Company B", slug="company-b")
            session.add_all([org_a, org_b])
            await session.flush()

            roles_a = await seed_default_org_roles(session, org_a.id)
            roles_b = await seed_default_org_roles(session, org_b.id)

            svc = AuthorizationService(session)
            owner = await svc.create_user(
                UserCreateRequest(first_name="Aravindhan", email="owner@example.com")
            )
            analyst = await svc.create_user(
                UserCreateRequest(first_name="Ravi", email="analyst@example.com")
            )

            # Aravindhan: Owner in Company A, Analyst in Company B
            mem_a_owner = await svc.add_member(
                organization_id=org_a.id,
                user_id=owner.id,
                role_id=roles_a["organization-owner"].id,
            )
            mem_b_analyst = await svc.add_member(
                organization_id=org_b.id,
                user_id=owner.id,
                role_id=roles_b["analyst"].id,
            )
            mem_a_analyst = await svc.add_member(
                organization_id=org_a.id,
                user_id=analyst.id,
                role_id=roles_a["analyst"].id,
            )
            await session.commit()
            return {
                "org_a": org_a.id,
                "org_b": org_b.id,
                "owner": owner.id,
                "analyst": analyst.id,
                "roles_a": {k: v.id for k, v in roles_a.items()},
                "roles_b": {k: v.id for k, v in roles_b.items()},
                "mem_a_owner": mem_a_owner.id,
                "mem_b_analyst": mem_b_analyst.id,
                "mem_a_analyst": mem_a_analyst.id,
            }

    ids = asyncio.run(_init())
    app = create_app(
        Settings(_env_file=None, APP_ENV="test", DATABASE_ENABLED=False)  # type: ignore[call-arg]
    )

    async def _override_db():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_async_db] = _override_db
    return app, engine, factory, ids


def test_rbac_routes_fail_closed_without_auth() -> None:
    app, engine, _, ids = _setup_rbac_db()
    client = TestClient(app)
    assert client.get("/api/v1/users/me").status_code == 401
    assert client.get("/api/v1/permissions").status_code == 401
    assert client.get(f"/api/v1/organizations/{ids['org_a']}/members").status_code == 401
    asyncio.run(engine.dispose())


def test_multi_org_roles_effective_permissions_and_isolation() -> None:
    app, engine, _, ids = _setup_rbac_db()
    client = TestClient(app)

    owner_principal = AuthenticatedPrincipal(
        user_id=ids["owner"],
        authorized_org_ids=frozenset({ids["org_a"], ids["org_b"]}),
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_principal

    # Company A: full owner permissions
    pa = client.get(f"/api/v1/organizations/{ids['org_a']}/me/permissions")
    assert pa.status_code == 200
    assert "organization-owner" in pa.json()["role_slugs"]
    assert "billing.manage" in pa.json()["permissions"]

    # Company B: analyst permissions ONLY (cannot manage billing or list members)
    pb = client.get(f"/api/v1/organizations/{ids['org_b']}/me/permissions")
    assert pb.status_code == 200
    assert pb.json()["role_slugs"] == ["analyst"]
    assert "analytics.read" in pb.json()["permissions"]
    assert "billing.manage" not in pb.json()["permissions"]

    # Cannot list Company B members as Analyst
    assert client.get(f"/api/v1/organizations/{ids['org_b']}/members").status_code == 403

    # Cannot assign Company B role to Company A member (cross-tenant role prevention)
    cross_assign = client.post(
        f"/api/v1/organizations/{ids['org_a']}/members/{ids['mem_a_analyst']}/roles",
        json={"role_id": str(ids["roles_b"]["dispatcher"])},
    )
    assert cross_assign.status_code == 404

    # Last owner protection: cannot remove final active Organization Owner
    last_owner = client.delete(f"/api/v1/organizations/{ids['org_a']}/members/{ids['mem_a_owner']}")
    assert last_owner.status_code == 409

    # Custom role creation + protected system role modification blocked
    custom = client.post(
        f"/api/v1/organizations/{ids['org_a']}/roles",
        json={
            "name": "Night Dispatcher",
            "slug": "night-dispatcher",
            "permission_codes": ["dashboard.read", "incidents.read"],
        },
    )
    assert custom.status_code == 201
    custom_id = custom.json()["id"]

    # Duplicate role slug rejected
    dup_role = client.post(
        f"/api/v1/organizations/{ids['org_a']}/roles",
        json={"name": "Night Dispatcher 2", "slug": "night-dispatcher"},
    )
    assert dup_role.status_code == 409

    # System role deletion blocked
    sys_del = client.delete(
        f"/api/v1/organizations/{ids['org_a']}/roles/{ids['roles_a']['organization-owner']}"
    )
    assert sys_del.status_code == 403

    # Custom role can be deleted cleanly
    assert (
        client.delete(f"/api/v1/organizations/{ids['org_a']}/roles/{custom_id}").status_code == 204
    )

    # Invitations: create, duplicate blocked, revoke
    inv = client.post(
        f"/api/v1/organizations/{ids['org_a']}/invitations",
        json={
            "invited_email": "new.driver@example.com",
            "role_id": str(ids["roles_a"]["dispatcher"]),
        },
    )
    assert inv.status_code == 201
    assert "token_hash" not in inv.json()  # Never leak raw/hashed tokens in API response
    inv_id = inv.json()["id"]

    dup_inv = client.post(
        f"/api/v1/organizations/{ids['org_a']}/invitations",
        json={"invited_email": "new.driver@example.com"},
    )
    assert dup_inv.status_code == 409

    revoked = client.delete(f"/api/v1/organizations/{ids['org_a']}/invitations/{inv_id}")
    assert revoked.status_code == 204

    asyncio.run(engine.dispose())


def test_platform_permission_separation_and_suspended_user_blocked() -> None:
    _, engine, factory, ids = _setup_rbac_db()

    async def _run() -> None:
        async with factory() as session:
            svc = AuthorizationService(session)
            # Organization Owner does NOT have platform permissions
            has_plat = await svc.validate_platform_permission(
                user_id=ids["owner"],
                platform_permission_code="platform.organizations.suspend",
            )
            assert has_plat is False

            # Suspend user globally -> blocked in both Company A and Company B
            user = await svc.get_active_user(ids["analyst"])
            user.status = UserStatus.SUSPENDED.value
            await session.commit()

            allowed = await svc.has_permission(
                user_id=ids["analyst"],
                organization_id=ids["org_a"],
                permission_code="analytics.read",
            )
            assert allowed is False

            # Duplicate email rejected
            try:
                await svc.create_user(
                    UserCreateRequest(first_name="Dup", email="OWNER@example.com")
                )
                raise AssertionError("Expected duplicate email error")
            except Exception as exc:
                assert getattr(exc, "status_code", None) == 409

            # Non-existent user fails closed
            assert (
                await svc.has_permission(
                    user_id=uuid.uuid4(),
                    organization_id=ids["org_a"],
                    permission_code="dashboard.read",
                )
                is False
            )

    asyncio.run(_run())
    asyncio.run(engine.dispose())
