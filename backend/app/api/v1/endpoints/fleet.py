"""Protected Fleet Management API endpoints (Drivers, Vehicles, Assignments, etc.)."""

import uuid
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Header, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.endpoints.voice_agents import _resolve_org_id
from app.core.exceptions import AppAPIError
from app.core.tenancy import AuthenticatedPrincipal
from app.db.async_session import get_async_db
from app.dependencies.organization import get_current_principal
from app.models.depot import Depot
from app.models.driver import Driver
from app.models.driver_status_history import DriverStatusHistory
from app.models.vehicle import Vehicle
from app.models.vehicle_assignment import AssignmentStatus, VehicleAssignment
from app.models.vehicle_location import VehicleLocationEvent
from app.models.vehicle_maintenance import VehicleMaintenanceRecord
from app.models.warehouse import Warehouse
from app.schemas.fleet import (
    AssignmentCancelRequest,
    AssignmentCreateRequest,
    AssignmentReassignRequest,
    AssignmentResponse,
    DepotCreateRequest,
    DepotResponse,
    DriverAvailabilityUpdateRequest,
    DriverCreateRequest,
    DriverResponse,
    DriverStatusUpdateRequest,
    DriverUpdateRequest,
    FleetSummaryResponse,
    LocationCreateRequest,
    LocationEventResponse,
    MaintenanceCreateRequest,
    MaintenanceResponse,
    VehicleCreateRequest,
    VehicleResponse,
    VehicleStatusUpdateRequest,
    VehicleUpdateRequest,
    WarehouseCreateRequest,
    WarehouseResponse,
    mask_phone_number,
)
from app.services.authorization_service import AuthorizationService
from app.services.fleet_service import FleetService

router = APIRouter(tags=["Fleet Management"])


def _mask_driver_if_needed(driver: Driver, *, can_read_contact: bool) -> DriverResponse:
    resp = DriverResponse.model_validate(driver)
    if not can_read_contact:
        resp.phone_number = mask_phone_number(driver.phone_number)
    return resp


# --- Fleet Summary ---


@router.get("/fleet/summary", response_model=FleetSummaryResponse)
async def get_fleet_summary(
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> FleetSummaryResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="fleet.summary.read"
    )
    return await FleetService(session).get_summary(organization_id=org_id)


# --- Depots & Warehouses ---


@router.post("/depots", response_model=DepotResponse, status_code=201)
async def create_depot(
    payload: DepotCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DepotResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="depots.manage"
    )
    return DepotResponse.model_validate(
        await FleetService(session).create_depot(organization_id=org_id, payload=payload)
    )


@router.get("/depots", response_model=list[DepotResponse])
async def list_depots(
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[DepotResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="depots.read"
    )
    rows = (
        (
            await session.execute(
                select(Depot).where(Depot.organization_id == org_id, Depot.deleted_at.is_(None))
            )
        )
        .scalars()
        .all()
    )
    return [DepotResponse.model_validate(r) for r in rows]


@router.post("/warehouses", response_model=WarehouseResponse, status_code=201)
async def create_warehouse(
    payload: WarehouseCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> WarehouseResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="warehouses.manage"
    )
    return WarehouseResponse.model_validate(
        await FleetService(session).create_warehouse(organization_id=org_id, payload=payload)
    )


@router.get("/warehouses", response_model=list[WarehouseResponse])
async def list_warehouses(
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[WarehouseResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="warehouses.read"
    )
    rows = (
        (
            await session.execute(
                select(Warehouse).where(
                    Warehouse.organization_id == org_id, Warehouse.deleted_at.is_(None)
                )
            )
        )
        .scalars()
        .all()
    )
    return [WarehouseResponse.model_validate(r) for r in rows]


# --- Drivers ---


@router.post("/drivers", response_model=DriverResponse, status_code=201)
async def create_driver(
    payload: DriverCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DriverResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.create"
    )
    d = await FleetService(session).create_driver(
        organization_id=org_id, payload=payload, actor_user_id=principal.user_id
    )
    return DriverResponse.model_validate(d)


@router.get("/drivers", response_model=list[DriverResponse])
async def list_drivers(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[DriverResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    auth = AuthorizationService(session)
    await auth.require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.read"
    )
    # Phone numbers are ALWAYS masked in general list responses for driver privacy
    rows = (
        (
            await session.execute(
                select(Driver)
                .where(Driver.organization_id == org_id, Driver.deleted_at.is_(None))
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    return [_mask_driver_if_needed(d, can_read_contact=False) for d in rows]


@router.get("/drivers/{driver_id}", response_model=DriverResponse)
async def get_driver(
    driver_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DriverResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    auth = AuthorizationService(session)
    await auth.require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.read"
    )
    can_contact = await auth.has_permission(
        user_id=principal.user_id,
        organization_id=org_id,
        permission_code="drivers.contact.read",
    )
    d = await FleetService(session).get_driver(organization_id=org_id, driver_id=driver_id)
    return _mask_driver_if_needed(d, can_read_contact=can_contact)


@router.patch("/drivers/{driver_id}", response_model=DriverResponse)
async def patch_driver(
    driver_id: uuid.UUID,
    payload: DriverUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DriverResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.update"
    )
    return DriverResponse.model_validate(
        await FleetService(session).update_driver(
            organization_id=org_id,
            driver_id=driver_id,
            payload=payload,
            actor_user_id=principal.user_id,
        )
    )


@router.delete("/drivers/{driver_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_driver(
    driver_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> Response:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.delete"
    )
    d = await FleetService(session).get_driver(organization_id=org_id, driver_id=driver_id)
    d.deleted_at = datetime.now(UTC)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch("/drivers/{driver_id}/status", response_model=DriverResponse)
async def patch_driver_status(
    driver_id: uuid.UUID,
    payload: DriverStatusUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DriverResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.update"
    )
    return DriverResponse.model_validate(
        await FleetService(session).update_driver_status(
            organization_id=org_id,
            driver_id=driver_id,
            new_status=payload.status,
            reason=payload.reason,
            actor_user_id=principal.user_id,
        )
    )


@router.patch("/drivers/{driver_id}/availability", response_model=DriverResponse)
async def patch_driver_availability(
    driver_id: uuid.UUID,
    payload: DriverAvailabilityUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> DriverResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.update"
    )
    return DriverResponse.model_validate(
        await FleetService(session).update_driver_availability(
            organization_id=org_id,
            driver_id=driver_id,
            availability_status=payload.availability_status,
            reason=payload.reason,
            actor_user_id=principal.user_id,
        )
    )


@router.get("/drivers/{driver_id}/status-history")
async def get_driver_status_history(
    driver_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[dict]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="drivers.read"
    )
    await FleetService(session).get_driver(organization_id=org_id, driver_id=driver_id)
    rows = (
        (
            await session.execute(
                select(DriverStatusHistory)
                .where(
                    DriverStatusHistory.organization_id == org_id,
                    DriverStatusHistory.driver_id == driver_id,
                )
                .order_by(DriverStatusHistory.changed_at.desc())
            )
        )
        .scalars()
        .all()
    )
    return [
        {
            "id": str(r.id),
            "previous_status": r.previous_status,
            "new_status": r.new_status,
            "reason": r.reason,
            "source": r.source,
            "changed_at": r.changed_at.isoformat(),
        }
        for r in rows
    ]


# --- Vehicles & Locations ---


@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
async def create_vehicle(
    payload: VehicleCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VehicleResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="vehicles.create"
    )
    return VehicleResponse.model_validate(
        await FleetService(session).create_vehicle(
            organization_id=org_id, payload=payload, actor_user_id=principal.user_id
        )
    )


@router.get("/vehicles", response_model=list[VehicleResponse])
async def list_vehicles(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[VehicleResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="vehicles.read"
    )
    rows = (
        (
            await session.execute(
                select(Vehicle)
                .where(Vehicle.organization_id == org_id, Vehicle.deleted_at.is_(None))
                .limit(limit)
                .offset(offset)
            )
        )
        .scalars()
        .all()
    )
    return [VehicleResponse.model_validate(v) for v in rows]


@router.get("/vehicles/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(
    vehicle_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VehicleResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="vehicles.read"
    )
    return VehicleResponse.model_validate(
        await FleetService(session).get_vehicle(organization_id=org_id, vehicle_id=vehicle_id)
    )


@router.patch("/vehicles/{vehicle_id}", response_model=VehicleResponse)
async def patch_vehicle(
    vehicle_id: uuid.UUID,
    payload: VehicleUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VehicleResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="vehicles.update"
    )
    return VehicleResponse.model_validate(
        await FleetService(session).update_vehicle(
            organization_id=org_id,
            vehicle_id=vehicle_id,
            payload=payload,
            actor_user_id=principal.user_id,
        )
    )


@router.patch("/vehicles/{vehicle_id}/status", response_model=VehicleResponse)
async def patch_vehicle_status(
    vehicle_id: uuid.UUID,
    payload: VehicleStatusUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VehicleResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="vehicles.update"
    )
    v = await FleetService(session).get_vehicle(organization_id=org_id, vehicle_id=vehicle_id)
    v.operational_status = payload.operational_status.value
    await session.commit()
    await session.refresh(v)
    return VehicleResponse.model_validate(v)


@router.post(
    "/vehicles/{vehicle_id}/locations", response_model=LocationEventResponse, status_code=201
)
async def post_vehicle_location(
    vehicle_id: uuid.UUID,
    payload: LocationCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> LocationEventResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="fleet.locations.write"
    )
    evt = await FleetService(session).record_location(
        organization_id=org_id, vehicle_id=vehicle_id, payload=payload
    )
    return LocationEventResponse.model_validate(evt)


@router.get("/vehicles/{vehicle_id}/location", response_model=LocationEventResponse)
async def get_vehicle_location(
    vehicle_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> LocationEventResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="fleet.locations.read"
    )
    evt = await FleetService(session).get_latest_location(
        organization_id=org_id, vehicle_id=vehicle_id
    )
    if evt is None:
        raise AppAPIError(
            status_code=404, code="LOCATION_NOT_FOUND", message="No location recorded yet."
        )
    rec_utc = evt.recorded_at if evt.recorded_at.tzinfo else evt.recorded_at.replace(tzinfo=UTC)
    resp = LocationEventResponse.model_validate(evt)
    resp.is_stale = (datetime.now(UTC) - rec_utc) > timedelta(minutes=30)
    return resp


@router.get("/vehicles/{vehicle_id}/location-history", response_model=list[LocationEventResponse])
async def get_vehicle_location_history(
    vehicle_id: uuid.UUID,
    limit: int = Query(default=100, ge=1, le=500),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[LocationEventResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id,
        organization_id=org_id,
        permission_code="fleet.locations.history.read",
    )
    await FleetService(session).get_vehicle(organization_id=org_id, vehicle_id=vehicle_id)
    rows = (
        (
            await session.execute(
                select(VehicleLocationEvent)
                .where(
                    VehicleLocationEvent.organization_id == org_id,
                    VehicleLocationEvent.vehicle_id == vehicle_id,
                )
                .order_by(VehicleLocationEvent.recorded_at.desc())
                .limit(limit)
            )
        )
        .scalars()
        .all()
    )
    return [LocationEventResponse.model_validate(r) for r in rows]


# --- Assignments ---


@router.post("/fleet/assignments", response_model=AssignmentResponse, status_code=201)
async def create_assignment(
    payload: AssignmentCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AssignmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="assignments.create"
    )
    return AssignmentResponse.model_validate(
        await FleetService(session).create_assignment(
            organization_id=org_id, payload=payload, actor_user_id=principal.user_id
        )
    )


@router.get("/fleet/assignments", response_model=list[AssignmentResponse])
async def list_assignments(
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[AssignmentResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="assignments.read"
    )
    rows = (
        (
            await session.execute(
                select(VehicleAssignment)
                .where(VehicleAssignment.organization_id == org_id)
                .order_by(VehicleAssignment.created_at.desc())
            )
        )
        .scalars()
        .all()
    )
    return [AssignmentResponse.model_validate(r) for r in rows]


@router.post("/fleet/assignments/{assignment_id}/complete", response_model=AssignmentResponse)
async def complete_assignment(
    assignment_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AssignmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="assignments.update"
    )
    rec = (
        await session.execute(
            select(VehicleAssignment).where(
                VehicleAssignment.id == assignment_id,
                VehicleAssignment.organization_id == org_id,
            )
        )
    ).scalar_one_or_none()
    if rec is None:
        raise AppAPIError(
            status_code=404, code="ASSIGNMENT_NOT_FOUND", message="Assignment not found."
        )
    now = datetime.now(UTC)
    rec.assignment_status = AssignmentStatus.COMPLETED.value
    rec.completed_at = now
    rec.end_time = now
    await session.commit()
    await session.refresh(rec)
    return AssignmentResponse.model_validate(rec)


@router.post("/fleet/assignments/{assignment_id}/cancel", response_model=AssignmentResponse)
async def cancel_assignment(
    assignment_id: uuid.UUID,
    payload: AssignmentCancelRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AssignmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="assignments.cancel"
    )
    rec = (
        await session.execute(
            select(VehicleAssignment).where(
                VehicleAssignment.id == assignment_id,
                VehicleAssignment.organization_id == org_id,
            )
        )
    ).scalar_one_or_none()
    if rec is None:
        raise AppAPIError(
            status_code=404, code="ASSIGNMENT_NOT_FOUND", message="Assignment not found."
        )
    rec.assignment_status = AssignmentStatus.CANCELLED.value
    rec.cancellation_reason = payload.reason
    await session.commit()
    await session.refresh(rec)
    return AssignmentResponse.model_validate(rec)


@router.post("/fleet/assignments/{assignment_id}/reassign", response_model=AssignmentResponse)
async def reassign_assignment(
    assignment_id: uuid.UUID,
    payload: AssignmentReassignRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AssignmentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="assignments.update"
    )
    return AssignmentResponse.model_validate(
        await FleetService(session).reassign_driver(
            organization_id=org_id,
            assignment_id=assignment_id,
            new_driver_id=payload.new_driver_id,
            reason=payload.reason,
            actor_user_id=principal.user_id,
        )
    )


# --- Maintenance ---


@router.post("/fleet/maintenance", response_model=MaintenanceResponse, status_code=201)
async def create_maintenance(
    payload: MaintenanceCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> MaintenanceResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="maintenance.manage"
    )
    return MaintenanceResponse.model_validate(
        await FleetService(session).create_maintenance(
            organization_id=org_id, payload=payload, actor_user_id=principal.user_id
        )
    )


@router.get("/fleet/maintenance", response_model=list[MaintenanceResponse])
async def list_maintenance(
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[MaintenanceResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="maintenance.read"
    )
    rows = (
        (
            await session.execute(
                select(VehicleMaintenanceRecord).where(
                    VehicleMaintenanceRecord.organization_id == org_id
                )
            )
        )
        .scalars()
        .all()
    )
    return [MaintenanceResponse.model_validate(r) for r in rows]


@router.post("/fleet/maintenance/{maintenance_id}/start", response_model=MaintenanceResponse)
async def start_maintenance(
    maintenance_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> MaintenanceResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="maintenance.manage"
    )
    return MaintenanceResponse.model_validate(
        await FleetService(session).start_maintenance(
            organization_id=org_id, maintenance_id=maintenance_id
        )
    )


@router.post("/fleet/maintenance/{maintenance_id}/complete", response_model=MaintenanceResponse)
async def complete_maintenance(
    maintenance_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> MaintenanceResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="maintenance.manage"
    )
    return MaintenanceResponse.model_validate(
        await FleetService(session).complete_maintenance(
            organization_id=org_id, maintenance_id=maintenance_id
        )
    )
