"""Comprehensive tests for Phase 3 Task 06: Fleet Management, Isolation & AI Lookup."""

import asyncio
import uuid
from datetime import UTC, datetime, timedelta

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
from app.schemas.user import UserCreateRequest
from app.services.authorization_service import AuthorizationService
from app.services.fleet_lookup_service import FleetLookupService


def _setup_fleet_env():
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

            auth = AuthorizationService(session)
            owner_a = await auth.create_user(
                UserCreateRequest(first_name="OwnerA", email="ownera@example.com")
            )
            viewer_a = await auth.create_user(
                UserCreateRequest(first_name="ViewerA", email="viewera@example.com")
            )
            owner_b = await auth.create_user(
                UserCreateRequest(first_name="OwnerB", email="ownerb@example.com")
            )
            await auth.add_member(
                organization_id=org_a.id,
                user_id=owner_a.id,
                role_id=roles_a["organization-owner"].id,
            )
            await auth.add_member(
                organization_id=org_a.id,
                user_id=viewer_a.id,
                role_id=roles_a["viewer"].id,
            )
            await auth.add_member(
                organization_id=org_b.id,
                user_id=owner_b.id,
                role_id=roles_b["organization-owner"].id,
            )
            await session.commit()
            return {
                "org_a": org_a.id,
                "org_b": org_b.id,
                "owner_a": owner_a.id,
                "viewer_a": viewer_a.id,
                "owner_b": owner_b.id,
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


def test_fleet_full_lifecycle_conflicts_locations_summary_and_isolation() -> None:
    app, engine, factory, ids = _setup_fleet_env()
    client = TestClient(app)

    owner_a = AuthenticatedPrincipal(
        user_id=ids["owner_a"],
        authorized_org_ids=frozenset({ids["org_a"]}),
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_a

    # Empty org summary returns zeros
    empty_sum = client.get("/api/v1/fleet/summary")
    assert empty_sum.status_code == 200
    assert empty_sum.json()["total_drivers"] == 0
    assert empty_sum.json()["total_vehicles"] == 0

    # Depot & warehouse
    depot = client.post(
        "/api/v1/depots",
        json={"depot_code": "DEP-CBE", "name": "Coimbatore Hub", "city": "Coimbatore"},
    )
    assert depot.status_code == 201
    depot_id = depot.json()["id"]

    wh = client.post(
        "/api/v1/warehouses",
        json={
            "warehouse_code": "WH-CBE-1",
            "name": "Coimbatore Transit Hub",
            "warehouse_type": "TRANSIT_HUB",
            "associated_depot_id": depot_id,
            "total_docks": 12,
        },
    )
    assert wh.status_code == 201

    # Drivers (privacy masking in list response)
    drv1 = client.post(
        "/api/v1/drivers",
        json={
            "driver_code": "DRV-1001",
            "first_name": "Ramesh",
            "last_name": "Kumar",
            "phone_number": "+919876543210",
            "preferred_language": "ta-IN",
            "secondary_language": "en-IN",
            "home_depot_id": depot_id,
        },
    )
    assert drv1.status_code == 201
    d1_id = drv1.json()["id"]

    # Duplicate driver code rejected
    assert (
        client.post(
            "/api/v1/drivers",
            json={"driver_code": "drv-1001", "first_name": "Dup"},
        ).status_code
        == 409
    )

    drv2 = client.post(
        "/api/v1/drivers",
        json={"driver_code": "DRV-1002", "first_name": "Karthik"},
    )
    d2_id = drv2.json()["id"]

    listed_drivers = client.get("/api/v1/drivers")
    assert listed_drivers.status_code == 200
    ramesh_row = next(r for r in listed_drivers.json() if r["id"] == d1_id)
    assert ramesh_row["phone_number"] == "*********3210"

    # Detail view reveals full phone to authorized owner (`drivers.contact.read`)
    detail = client.get(f"/api/v1/drivers/{d1_id}")
    assert detail.status_code == 200
    assert detail.json()["phone_number"] == "+919876543210"

    # Driver status history recorded
    assert (
        client.patch(
            f"/api/v1/drivers/{d1_id}/availability",
            json={"availability_status": "OFF_DUTY", "reason": "Rest window"},
        ).status_code
        == 200
    )
    hist = client.get(f"/api/v1/drivers/{d1_id}/status-history")
    assert len(hist.json()) == 1

    # Vehicle creation & registration normalization
    veh = client.post(
        "/api/v1/vehicles",
        json={
            "vehicle_code": "VEH-1001",
            "registration_number": "TN 38 AB 1234",
            "vehicle_type": "HEAVY_TRUCK",
            "capacity_kg": 16000,
            "odometer_km": 45000,
        },
    )
    assert veh.status_code == 201
    v_id = veh.json()["id"]
    assert veh.json()["normalized_registration_number"] == "TN38AB1234"

    # Duplicate normalized registration rejected
    dup_veh = client.post(
        "/api/v1/vehicles",
        json={
            "vehicle_code": "VEH-1002",
            "registration_number": "tn38ab1234",
        },
    )
    assert dup_veh.status_code == 409

    # Invalid odometer / capacity rejected
    assert (
        client.post(
            "/api/v1/vehicles",
            json={
                "vehicle_code": "VEH-BAD",
                "registration_number": "KA01AA1111",
                "odometer_km": -5,
            },
        ).status_code
        == 422
    )

    # Assignments & overlap prevention
    a1 = client.post(
        "/api/v1/fleet/assignments",
        json={"driver_id": d1_id, "vehicle_id": v_id},
    )
    assert a1.status_code == 201
    a1_id = a1.json()["id"]

    # Double-booking same driver or vehicle rejected with 409
    assert (
        client.post(
            "/api/v1/fleet/assignments",
            json={"driver_id": d2_id, "vehicle_id": v_id},
        ).status_code
        == 409
    )

    # Reassignment preserves history and moves vehicle to driver 2
    reassigned = client.post(
        f"/api/v1/fleet/assignments/{a1_id}/reassign",
        json={"new_driver_id": d2_id, "reason": "Shift handoff"},
    )
    assert reassigned.status_code == 200
    assert reassigned.json()["driver_id"] == d2_id

    # Maintenance start sets UNDER_MAINTENANCE & complete restores AVAILABLE
    maint = client.post(
        "/api/v1/fleet/maintenance",
        json={"vehicle_id": v_id, "maintenance_type": "ROUTINE_SERVICE"},
    )
    assert maint.status_code == 201
    m_id = maint.json()["id"]
    assert client.post(f"/api/v1/fleet/maintenance/{m_id}/start").status_code == 200
    assert (
        client.get(f"/api/v1/vehicles/{v_id}").json()["operational_status"] == "UNDER_MAINTENANCE"
    )
    assert client.post(f"/api/v1/fleet/maintenance/{m_id}/complete").status_code == 200
    assert client.get(f"/api/v1/vehicles/{v_id}").json()["operational_status"] == "AVAILABLE"

    # Location history: duplicate external_event_id blocked, out-of-order keeps newest as latest
    now = datetime.now(UTC)
    newer = now.isoformat()
    older = (now - timedelta(hours=2)).isoformat()
    assert (
        client.post(
            f"/api/v1/vehicles/{v_id}/locations",
            json={
                "latitude": 11.0168,
                "longitude": 76.9558,
                "recorded_at": newer,
                "external_event_id": "gps_evt_1",
            },
        ).status_code
        == 201
    )
    assert (
        client.post(
            f"/api/v1/vehicles/{v_id}/locations",
            json={
                "latitude": 11.0,
                "longitude": 76.9,
                "recorded_at": newer,
                "external_event_id": "gps_evt_1",
            },
        ).status_code
        == 409
    )
    # Older event arriving late must NOT overwrite latest
    assert (
        client.post(
            f"/api/v1/vehicles/{v_id}/locations",
            json={"latitude": 10.5, "longitude": 76.2, "recorded_at": older},
        ).status_code
        == 201
    )
    latest = client.get(f"/api/v1/vehicles/{v_id}/location")
    assert latest.status_code == 200
    assert latest.json()["latitude"] == 11.0168

    # Invalid coordinates rejected
    assert (
        client.post(
            f"/api/v1/vehicles/{v_id}/locations",
            json={"latitude": 120.0, "longitude": 76.0, "recorded_at": newer},
        ).status_code
        == 422
    )

    # Real DB-backed summary
    summary = client.get("/api/v1/fleet/summary")
    assert summary.status_code == 200
    assert summary.json()["total_drivers"] == 2
    assert summary.json()["total_vehicles"] == 1
    assert summary.json()["active_assignments"] == 1
    assert summary.json()["total_depots"] == 1
    assert summary.json()["total_warehouses"] == 1

    # AI FleetLookupService tenant scoping & confirmation_required on unknown plate
    async def _check_lookup() -> None:
        async with factory() as session:
            lookup = FleetLookupService(session)
            found = await lookup.get_vehicle_by_registration(
                organization_id=ids["org_a"], registration_number="tn 38 ab 1234"
            )
            assert found.found is True
            cross = await lookup.get_vehicle_by_registration(
                organization_id=ids["org_b"], registration_number="TN38AB1234"
            )
            assert cross.found is False
            assert cross.confirmation_required is True
            d_lookup = await lookup.get_driver_by_code(
                organization_id=ids["org_a"], driver_code="DRV-1001"
            )
            assert d_lookup.found is True
            assert "phone_number" not in (d_lookup.data or {})

    asyncio.run(_check_lookup())

    # Cross-tenant isolation: Company B cannot access Company A fleet
    owner_b = AuthenticatedPrincipal(
        user_id=ids["owner_b"],
        authorized_org_ids=frozenset({ids["org_b"]}),
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_b
    assert client.get(f"/api/v1/drivers/{d1_id}").status_code == 404
    assert client.get(f"/api/v1/vehicles/{v_id}").status_code == 404
    assert client.get(f"/api/v1/vehicles/{v_id}/location").status_code == 404
    assert (
        client.post(
            "/api/v1/fleet/assignments",
            json={"driver_id": d1_id, "vehicle_id": str(uuid.uuid4())},
        ).status_code
        == 404
    )

    asyncio.run(engine.dispose())
