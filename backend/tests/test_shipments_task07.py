"""Comprehensive tests for Phase 3 Task 07: Customers, Shipments, Tracking, ETA & Delivery."""

import asyncio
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
from app.services.delay_detection_service import evaluate_delivery_delay
from app.services.shipment_lookup_service import ShipmentLookupService


def _setup_shipment_env():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    factory = async_sessionmaker(
        bind=engine, class_=AsyncSession, autoflush=False, expire_on_commit=False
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
            owner_b = await auth.create_user(
                UserCreateRequest(first_name="OwnerB", email="ownerb@example.com")
            )
            await auth.add_member(
                organization_id=org_a.id,
                user_id=owner_a.id,
                role_id=roles_a["organization-owner"].id,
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


def test_delay_detection_deterministic_rules() -> None:
    base = datetime(2027, 1, 10, 12, 0, tzinfo=UTC)
    deadline = datetime(2027, 1, 10, 18, 0, tzinfo=UTC)

    # 2-hour delay (18:00 promised vs 20:00 ETA)
    delayed = evaluate_delivery_delay(
        shipment_status="IN_TRANSIT",
        promised_delivery_at=deadline,
        current_eta=deadline + timedelta(hours=2),
        actual_delivery_at=None,
        now=base,
    )
    assert delayed.risk_status == "DELAYED"
    assert delayed.delay_minutes == 120

    # At risk (20 min buffer)
    at_risk = evaluate_delivery_delay(
        shipment_status="IN_TRANSIT",
        promised_delivery_at=deadline,
        current_eta=deadline - timedelta(minutes=20),
        actual_delivery_at=None,
        now=base,
    )
    assert at_risk.risk_status == "AT_RISK"

    # Overdue
    overdue = evaluate_delivery_delay(
        shipment_status="IN_TRANSIT",
        promised_delivery_at=deadline,
        current_eta=deadline,
        actual_delivery_at=None,
        now=deadline + timedelta(minutes=45),
    )
    assert overdue.risk_status == "OVERDUE"
    assert overdue.delay_minutes == 45

    # Missing ETA
    unknown = evaluate_delivery_delay(
        shipment_status="IN_TRANSIT",
        promised_delivery_at=deadline,
        current_eta=None,
        actual_delivery_at=None,
        now=base,
    )
    assert unknown.risk_status == "UNKNOWN"

    # Delivered on time
    on_time = evaluate_delivery_delay(
        shipment_status="DELIVERED",
        promised_delivery_at=deadline,
        current_eta=deadline,
        actual_delivery_at=deadline - timedelta(minutes=10),
        now=deadline,
    )
    assert on_time.risk_status == "DELIVERED_ON_TIME"


def test_full_customer_shipment_lifecycle_eta_pod_and_isolation() -> None:
    app, engine, factory, ids = _setup_shipment_env()
    client = TestClient(app)

    owner_a = AuthenticatedPrincipal(
        user_id=ids["owner_a"], authorized_org_ids=frozenset({ids["org_a"]})
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_a

    # Empty summary
    empty = client.get("/api/v1/shipments/summary")
    assert empty.status_code == 200
    assert empty.json()["total_shipments"] == 0
    assert empty.json()["on_time_delivery_percentage"] is None

    # Customer & multiple addresses
    cust = client.post(
        "/api/v1/customers",
        json={
            "customer_code": "CUST-01",
            "customer_name": "Kaveri Retail",
            "preferred_language": "ta-IN",
        },
    )
    assert cust.status_code == 201
    cust_id = cust.json()["id"]
    assert (
        client.post(
            f"/api/v1/customers/{cust_id}/addresses",
            json={"address_line_1": "12 MG Road", "city": "Bengaluru", "is_default": True},
        ).status_code
        == 201
    )

    # Create SHP-4812 with multi-stop route
    pickup = "2027-01-10T08:00:00+05:30"
    promised = "2027-01-10T18:00:00+05:30"
    ship = client.post(
        "/api/v1/shipments",
        json={
            "customer_id": cust_id,
            "shipment_number": "SHP-4812",
            "shipment_type": "FULL_TRUCK_LOAD",
            "priority": "HIGH",
            "cargo_description": "Packaged consumer goods",
            "package_count": 250,
            "total_weight_kg": 8500,
            "scheduled_pickup_at": pickup,
            "promised_delivery_at": promised,
            "stops": [
                {"stop_sequence": 1, "stop_type": "PICKUP", "city": "Coimbatore"},
                {"stop_sequence": 2, "stop_type": "WAREHOUSE", "city": "Salem"},
                {"stop_sequence": 3, "stop_type": "DELIVERY", "city": "Bengaluru"},
            ],
        },
    )
    assert ship.status_code == 201, ship.text
    s_id = ship.json()["id"]
    assert ship.json()["shipment_number"] == "SHP-4812"

    # Duplicate SHP-4812 inside SAME org rejected
    assert (
        client.post(
            "/api/v1/shipments",
            json={"customer_id": cust_id, "shipment_number": "SHP-4812"},
        ).status_code
        == 409
    )

    # Auto-generated shipment number SHP-000001
    auto = client.post("/api/v1/shipments", json={"customer_id": cust_id})
    assert auto.status_code == 201
    assert auto.json()["shipment_number"] == "SHP-000001"

    # Fleet assignment + capacity check
    drv = client.post("/api/v1/drivers", json={"driver_code": "DRV-77", "first_name": "Suresh"})
    veh = client.post(
        "/api/v1/vehicles",
        json={
            "vehicle_code": "VEH-77",
            "registration_number": "TN 38 XY 7777",
            "capacity_kg": 10000,
        },
    )
    va = client.post(
        "/api/v1/fleet/assignments",
        json={"driver_id": drv.json()["id"], "vehicle_id": veh.json()["id"]},
    )
    assert va.status_code == 201
    assert (
        client.post(
            f"/api/v1/shipments/{s_id}/assign",
            json={"vehicle_assignment_id": va.json()["id"]},
        ).status_code
        == 201
    )

    # Lifecycle: cannot jump straight to DELIVERED before pickup
    assert (
        client.patch(f"/api/v1/shipments/{s_id}/status", json={"status": "DELIVERED"}).status_code
        == 409
    )
    assert (
        client.patch(
            f"/api/v1/shipments/{s_id}/status",
            json={"status": "PICKED_UP", "idempotency_key": "evt_pick_1"},
        ).status_code
        == 200
    )
    # Idempotent retry succeeds cleanly
    assert (
        client.patch(
            f"/api/v1/shipments/{s_id}/status",
            json={"status": "PICKED_UP", "idempotency_key": "evt_pick_1"},
        ).status_code
        == 200
    )
    assert (
        client.patch(f"/api/v1/shipments/{s_id}/status", json={"status": "IN_TRANSIT"}).status_code
        == 200
    )

    # ETA proposal + confirmation (preserves original_eta, calculates 120-min delay)
    prop = client.post(
        f"/api/v1/shipments/{s_id}/eta-proposals",
        json={
            "proposed_eta": "2027-01-10T20:00:00+05:30",
            "eta_source": "DRIVER_REPORTED",
            "change_reason": "Heavy traffic near Krishnagiri",
        },
    )
    assert prop.status_code == 201
    assert prop.json()["delay_minutes"] == 120
    conf = client.post(f"/api/v1/shipments/{s_id}/eta-proposals/{prop.json()['id']}/confirm")
    assert conf.status_code == 200
    assert conf.json()["confirmation_status"] == "CONFIRMED"

    # Delivery exception & tracking
    assert (
        client.post(
            f"/api/v1/shipments/{s_id}/exceptions",
            json={
                "exception_type": "TRAFFIC_DELAY",
                "severity": "MEDIUM",
                "description": "Traffic bottleneck on NH-44",
            },
        ).status_code
        == 201
    )
    tracking = client.get(f"/api/v1/shipments/{s_id}/tracking")
    assert tracking.status_code == 200
    assert len(tracking.json()["active_exceptions"]) == 1
    assert len(tracking.json()["stops"]) == 3

    # Confirm delivery on stop 3 & prevent duplicate confirmation
    deliv_stop_id = next(
        st["id"] for st in tracking.json()["stops"] if st["stop_type"] == "DELIVERY"
    )
    assert (
        client.post(
            f"/api/v1/shipments/{s_id}/confirm-delivery",
            json={"delivery_stop_id": deliv_stop_id, "recipient_reference": "REC-01"},
        ).status_code
        == 201
    )
    assert (
        client.post(
            f"/api/v1/shipments/{s_id}/confirm-delivery",
            json={"delivery_stop_id": deliv_stop_id},
        ).status_code
        == 409
    )
    assert client.get(f"/api/v1/shipments/{s_id}").json()["shipment_status"] == "DELIVERED"

    # Multi-tenant: Company B can ALSO create SHP-4812 independently with zero leakage
    owner_b = AuthenticatedPrincipal(
        user_id=ids["owner_b"], authorized_org_ids=frozenset({ids["org_b"]})
    )
    app.dependency_overrides[get_current_principal] = lambda: owner_b
    cust_b = client.post(
        "/api/v1/customers",
        json={"customer_code": "CUST-B1", "customer_name": "Metro Traders"},
    )
    ship_b = client.post(
        "/api/v1/shipments",
        json={"customer_id": cust_b.json()["id"], "shipment_number": "SHP-4812"},
    )
    assert ship_b.status_code == 201
    assert client.get(f"/api/v1/shipments/{s_id}").status_code == 404

    # AI lookup service stays strictly tenant-scoped
    async def _check_lookup() -> None:
        async with factory() as session:
            lookup = ShipmentLookupService(session)
            res_a = await lookup.get_shipment_by_reference(
                organization_id=ids["org_a"], shipment_number="SHP-4812"
            )
            res_b = await lookup.get_shipment_by_reference(
                organization_id=ids["org_b"], shipment_number="SHP-4812"
            )
            assert res_a.found and res_b.found
            assert res_a.data["shipment_id"] != res_b.data["shipment_id"]  # type: ignore[index]
            missing = await lookup.get_shipment_by_reference(
                organization_id=ids["org_a"], shipment_number="SHP-UNKNOWN"
            )
            assert missing.found is False
            assert missing.confirmation_required is True

    asyncio.run(_check_lookup())
    asyncio.run(engine.dispose())
