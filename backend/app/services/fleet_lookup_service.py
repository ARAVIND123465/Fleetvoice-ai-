"""Authorized tenant-scoped FleetLookupService for future AI agent integration.

Organization context must ALWAYS come from the trusted backend session — never from
LLM-generated arguments. Returns minimal fields without exposing sensitive driver PII.
"""

import uuid
from dataclasses import dataclass
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.depot import Depot
from app.models.driver import Driver
from app.models.vehicle import Vehicle, normalize_registration_number
from app.models.vehicle_assignment import AssignmentStatus, VehicleAssignment
from app.models.vehicle_location import VehicleLocationEvent
from app.models.warehouse import Warehouse


@dataclass(frozen=True)
class FleetLookupResult:
    found: bool
    confirmation_required: bool
    data: dict[str, Any] | None = None
    message: str = ""


class FleetLookupService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_driver_by_code(
        self, *, organization_id: uuid.UUID, driver_code: str
    ) -> FleetLookupResult:
        row = (
            await self._session.execute(
                select(Driver).where(
                    Driver.organization_id == organization_id,
                    Driver.driver_code == driver_code.strip().upper(),
                    Driver.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if row is None:
            return FleetLookupResult(
                found=False,
                confirmation_required=True,
                message="No matching driver code found in this organization.",
            )
        return FleetLookupResult(
            found=True,
            confirmation_required=False,
            data={
                "driver_id": str(row.id),
                "driver_code": row.driver_code,
                "display_name": row.display_name,
                "preferred_language": row.preferred_language,
                "administrative_status": row.administrative_status,
                "availability_status": row.availability_status,
            },
        )

    async def get_vehicle_by_registration(
        self, *, organization_id: uuid.UUID, registration_number: str
    ) -> FleetLookupResult:
        norm = normalize_registration_number(registration_number)
        row = (
            await self._session.execute(
                select(Vehicle).where(
                    Vehicle.organization_id == organization_id,
                    Vehicle.normalized_registration_number == norm,
                    Vehicle.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if row is None:
            return FleetLookupResult(
                found=False,
                confirmation_required=True,
                message="Vehicle registration not found; please confirm the exact plate number.",
            )
        return FleetLookupResult(
            found=True,
            confirmation_required=False,
            data={
                "vehicle_id": str(row.id),
                "vehicle_code": row.vehicle_code,
                "registration_number": row.registration_number,
                "vehicle_type": row.vehicle_type,
                "operational_status": row.operational_status,
            },
        )

    async def get_current_vehicle_assignment(
        self, *, organization_id: uuid.UUID, vehicle_id: uuid.UUID
    ) -> FleetLookupResult:
        row = (
            await self._session.execute(
                select(VehicleAssignment).where(
                    VehicleAssignment.organization_id == organization_id,
                    VehicleAssignment.vehicle_id == vehicle_id,
                    VehicleAssignment.assignment_status == AssignmentStatus.ACTIVE.value,
                )
            )
        ).scalar_one_or_none()
        if row is None:
            return FleetLookupResult(found=False, confirmation_required=False)
        return FleetLookupResult(
            found=True,
            confirmation_required=False,
            data={
                "assignment_id": str(row.id),
                "driver_id": str(row.driver_id),
                "vehicle_id": str(row.vehicle_id),
                "assignment_status": row.assignment_status,
            },
        )

    async def get_latest_vehicle_location(
        self, *, organization_id: uuid.UUID, vehicle_id: uuid.UUID
    ) -> FleetLookupResult:
        row = (
            await self._session.execute(
                select(VehicleLocationEvent)
                .where(
                    VehicleLocationEvent.organization_id == organization_id,
                    VehicleLocationEvent.vehicle_id == vehicle_id,
                )
                .order_by(VehicleLocationEvent.recorded_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if row is None:
            return FleetLookupResult(found=False, confirmation_required=False)
        return FleetLookupResult(
            found=True,
            confirmation_required=False,
            data={
                "latitude": row.latitude,
                "longitude": row.longitude,
                "recorded_at": row.recorded_at.isoformat(),
                "location_source": row.location_source,
            },
        )

    async def get_depot_information(
        self, *, organization_id: uuid.UUID, depot_id: uuid.UUID
    ) -> FleetLookupResult:
        row = (
            await self._session.execute(
                select(Depot).where(
                    Depot.id == depot_id,
                    Depot.organization_id == organization_id,
                    Depot.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if row is None:
            return FleetLookupResult(found=False, confirmation_required=False)
        return FleetLookupResult(
            found=True,
            confirmation_required=False,
            data={"depot_id": str(row.id), "depot_code": row.depot_code, "name": row.name},
        )

    async def get_warehouse_information(
        self, *, organization_id: uuid.UUID, warehouse_id: uuid.UUID
    ) -> FleetLookupResult:
        row = (
            await self._session.execute(
                select(Warehouse).where(
                    Warehouse.id == warehouse_id,
                    Warehouse.organization_id == organization_id,
                    Warehouse.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if row is None:
            return FleetLookupResult(found=False, confirmation_required=False)
        return FleetLookupResult(
            found=True,
            confirmation_required=False,
            data={
                "warehouse_id": str(row.id),
                "warehouse_code": row.warehouse_code,
                "name": row.name,
            },
        )
