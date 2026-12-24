"""Fleet Management async business service covering drivers, vehicles, assignments, etc."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.models.depot import Depot
from app.models.driver import Driver, DriverAdminStatus, DriverAvailabilityStatus
from app.models.driver_status_history import DriverStatusHistory
from app.models.vehicle import Vehicle, VehicleOperationalStatus, normalize_registration_number
from app.models.vehicle_assignment import AssignmentStatus, VehicleAssignment
from app.models.vehicle_location import VehicleLocationEvent
from app.models.vehicle_maintenance import MaintenanceStatus, VehicleMaintenanceRecord
from app.models.warehouse import Warehouse
from app.schemas.fleet import (
    AssignmentCreateRequest,
    DepotCreateRequest,
    DriverCreateRequest,
    DriverUpdateRequest,
    FleetSummaryResponse,
    LocationCreateRequest,
    MaintenanceCreateRequest,
    VehicleCreateRequest,
    VehicleUpdateRequest,
    WarehouseCreateRequest,
)


def _utc_now() -> datetime:
    return datetime.now(UTC)


class FleetService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # --- Depots & Warehouses ---

    async def create_depot(
        self, *, organization_id: uuid.UUID, payload: DepotCreateRequest
    ) -> Depot:
        depot = Depot(
            organization_id=organization_id,
            depot_code=payload.depot_code.strip().upper(),
            name=payload.name.strip(),
            address=payload.address,
            city=payload.city,
            state=payload.state,
            country_code=payload.country_code.upper(),
            postal_code=payload.postal_code,
            latitude=payload.latitude,
            longitude=payload.longitude,
            contact_name=payload.contact_name,
            contact_phone=payload.contact_phone,
            contact_email=str(payload.contact_email) if payload.contact_email else None,
            timezone=payload.timezone,
            operating_hours=payload.operating_hours,
        )
        self._session.add(depot)
        try:
            await self._session.commit()
            await self._session.refresh(depot)
            return depot
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_DEPOT_CODE",
                message=f"Depot code '{depot.depot_code}' already exists.",
            ) from exc

    async def create_warehouse(
        self, *, organization_id: uuid.UUID, payload: WarehouseCreateRequest
    ) -> Warehouse:
        if payload.associated_depot_id is not None:
            depot = (
                await self._session.execute(
                    select(Depot.id).where(
                        Depot.id == payload.associated_depot_id,
                        Depot.organization_id == organization_id,
                        Depot.deleted_at.is_(None),
                    )
                )
            ).scalar_one_or_none()
            if depot is None:
                raise AppAPIError(
                    status_code=404,
                    code="DEPOT_NOT_FOUND",
                    message="Associated depot not found in this organization.",
                )
        wh = Warehouse(
            organization_id=organization_id,
            warehouse_code=payload.warehouse_code.strip().upper(),
            name=payload.name.strip(),
            warehouse_type=payload.warehouse_type.value,
            associated_depot_id=payload.associated_depot_id,
            city=payload.city,
            state=payload.state,
            latitude=payload.latitude,
            longitude=payload.longitude,
            total_docks=payload.total_docks,
        )
        self._session.add(wh)
        try:
            await self._session.commit()
            await self._session.refresh(wh)
            return wh
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_WAREHOUSE_CODE",
                message=f"Warehouse code '{wh.warehouse_code}' already exists.",
            ) from exc

    # --- Drivers ---

    async def create_driver(
        self,
        *,
        organization_id: uuid.UUID,
        payload: DriverCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> Driver:
        if payload.home_depot_id is not None:
            depot = (
                await self._session.execute(
                    select(Depot.id).where(
                        Depot.id == payload.home_depot_id,
                        Depot.organization_id == organization_id,
                        Depot.deleted_at.is_(None),
                    )
                )
            ).scalar_one_or_none()
            if depot is None:
                raise AppAPIError(
                    status_code=404,
                    code="DEPOT_NOT_FOUND",
                    message="Home depot not found in this organization.",
                )
        display = (
            f"{payload.first_name.strip()} {payload.last_name.strip()}".strip()
            if payload.last_name
            else payload.first_name.strip()
        )
        driver = Driver(
            organization_id=organization_id,
            driver_code=payload.driver_code.strip().upper(),
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip() if payload.last_name else None,
            display_name=display,
            phone_number=payload.phone_number,
            alternate_phone_number=payload.alternate_phone_number,
            email=str(payload.email) if payload.email else None,
            preferred_language=payload.preferred_language,
            secondary_language=payload.secondary_language,
            employment_type=payload.employment_type.value,
            home_depot_id=payload.home_depot_id,
            administrative_status=payload.administrative_status.value,
            availability_status=payload.availability_status.value,
            joining_date=payload.joining_date,
            created_by=actor_user_id,
            updated_by=actor_user_id,
        )
        self._session.add(driver)
        try:
            await self._session.commit()
            await self._session.refresh(driver)
            return driver
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_DRIVER_CODE",
                message=f"Driver code '{driver.driver_code}' already exists.",
            ) from exc

    async def get_driver(
        self, *, organization_id: uuid.UUID, driver_id: uuid.UUID
    ) -> Driver:
        driver = (
            await self._session.execute(
                select(Driver).where(
                    Driver.id == driver_id,
                    Driver.organization_id == organization_id,
                    Driver.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if driver is None:
            raise AppAPIError(
                status_code=404, code="DRIVER_NOT_FOUND", message="Driver not found."
            )
        return driver

    async def update_driver(
        self,
        *,
        organization_id: uuid.UUID,
        driver_id: uuid.UUID,
        payload: DriverUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> Driver:
        driver = await self.get_driver(organization_id=organization_id, driver_id=driver_id)
        for k, v in payload.model_dump(exclude_unset=True).items():
            setattr(driver, k, v)
        driver.display_name = (
            f"{driver.first_name} {driver.last_name}".strip()
            if driver.last_name
            else driver.first_name
        )
        driver.updated_by = actor_user_id
        driver.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(driver)
        return driver

    async def update_driver_status(
        self,
        *,
        organization_id: uuid.UUID,
        driver_id: uuid.UUID,
        new_status: DriverAdminStatus,
        reason: str | None,
        actor_user_id: uuid.UUID,
    ) -> Driver:
        driver = await self.get_driver(organization_id=organization_id, driver_id=driver_id)
        prev = driver.administrative_status
        driver.administrative_status = new_status.value
        driver.archived_at = _utc_now() if new_status == DriverAdminStatus.ARCHIVED else None
        driver.updated_by = actor_user_id
        driver.updated_at = _utc_now()
        self._session.add(
            DriverStatusHistory(
                organization_id=organization_id,
                driver_id=driver.id,
                previous_status=prev,
                new_status=new_status.value,
                reason=reason,
                changed_by=actor_user_id,
                source="MANUAL",
            )
        )
        await self._session.commit()
        await self._session.refresh(driver)
        return driver

    async def update_driver_availability(
        self,
        *,
        organization_id: uuid.UUID,
        driver_id: uuid.UUID,
        availability_status: DriverAvailabilityStatus,
        reason: str | None,
        actor_user_id: uuid.UUID,
    ) -> Driver:
        driver = await self.get_driver(organization_id=organization_id, driver_id=driver_id)
        prev = driver.availability_status
        driver.availability_status = availability_status.value
        driver.updated_by = actor_user_id
        self._session.add(
            DriverStatusHistory(
                organization_id=organization_id,
                driver_id=driver.id,
                previous_status=f"avail:{prev}",
                new_status=f"avail:{availability_status.value}",
                reason=reason,
                changed_by=actor_user_id,
                source="MANUAL",
            )
        )
        await self._session.commit()
        await self._session.refresh(driver)
        return driver

    # --- Vehicles ---

    async def create_vehicle(
        self,
        *,
        organization_id: uuid.UUID,
        payload: VehicleCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> Vehicle:
        norm_reg = normalize_registration_number(payload.registration_number)
        if not norm_reg:
            raise AppAPIError(
                status_code=422,
                code="INVALID_REGISTRATION",
                message="Invalid vehicle registration number.",
            )
        vehicle = Vehicle(
            organization_id=organization_id,
            vehicle_code=payload.vehicle_code.strip().upper(),
            registration_number=payload.registration_number.strip(),
            normalized_registration_number=norm_reg,
            vehicle_type=payload.vehicle_type.value,
            manufacturer=payload.manufacturer,
            model_name=payload.model_name,
            manufacturing_year=payload.manufacturing_year,
            fuel_type=payload.fuel_type.value,
            ownership_type=payload.ownership_type.value,
            capacity_kg=payload.capacity_kg,
            capacity_volume_m3=payload.capacity_volume_m3,
            home_depot_id=payload.home_depot_id,
            operational_status=payload.operational_status.value,
            odometer_km=payload.odometer_km,
            last_service_date=payload.last_service_date,
            next_service_date=payload.next_service_date,
            created_by=actor_user_id,
            updated_by=actor_user_id,
        )
        self._session.add(vehicle)
        try:
            await self._session.commit()
            await self._session.refresh(vehicle)
            return vehicle
        except IntegrityError as exc:
            await self._session.rollback()
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_VEHICLE",
                message="Vehicle code or normalized registration number already exists.",
            ) from exc

    async def get_vehicle(
        self, *, organization_id: uuid.UUID, vehicle_id: uuid.UUID
    ) -> Vehicle:
        vehicle = (
            await self._session.execute(
                select(Vehicle).where(
                    Vehicle.id == vehicle_id,
                    Vehicle.organization_id == organization_id,
                    Vehicle.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if vehicle is None:
            raise AppAPIError(
                status_code=404, code="VEHICLE_NOT_FOUND", message="Vehicle not found."
            )
        return vehicle

    async def update_vehicle(
        self,
        *,
        organization_id: uuid.UUID,
        vehicle_id: uuid.UUID,
        payload: VehicleUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> Vehicle:
        vehicle = await self.get_vehicle(organization_id=organization_id, vehicle_id=vehicle_id)
        for k, v in payload.model_dump(exclude_unset=True).items():
            setattr(vehicle, k, v.value if hasattr(v, "value") else v)
        vehicle.updated_by = actor_user_id
        vehicle.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(vehicle)
        return vehicle

    # --- Assignments ---

    async def _check_assignment_eligibility(
        self,
        *,
        organization_id: uuid.UUID,
        driver_id: uuid.UUID,
        vehicle_id: uuid.UUID,
    ) -> tuple[Driver, Vehicle]:
        driver = await self.get_driver(organization_id=organization_id, driver_id=driver_id)
        if driver.administrative_status != DriverAdminStatus.ACTIVE.value:
            raise AppAPIError(
                status_code=409,
                code="DRIVER_UNAVAILABLE",
                message=f"Driver is {driver.administrative_status} and cannot be assigned.",
            )
        vehicle = await self.get_vehicle(organization_id=organization_id, vehicle_id=vehicle_id)
        if vehicle.operational_status != VehicleOperationalStatus.AVAILABLE.value:
            raise AppAPIError(
                status_code=409,
                code="VEHICLE_UNAVAILABLE",
                message=f"Vehicle is {vehicle.operational_status} and cannot be assigned.",
            )
        active_maint = (
            await self._session.execute(
                select(VehicleMaintenanceRecord.id).where(
                    VehicleMaintenanceRecord.organization_id == organization_id,
                    VehicleMaintenanceRecord.vehicle_id == vehicle_id,
                    VehicleMaintenanceRecord.maintenance_status == MaintenanceStatus.IN_PROGRESS.value,
                )
            )
        ).scalar_one_or_none()
        if active_maint is not None:
            raise AppAPIError(
                status_code=409,
                code="VEHICLE_IN_MAINTENANCE",
                message="Vehicle has active maintenance in progress.",
            )
        return driver, vehicle

    async def create_assignment(
        self,
        *,
        organization_id: uuid.UUID,
        payload: AssignmentCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> VehicleAssignment:
        start = payload.start_time or _utc_now()
        if payload.end_time is not None and payload.end_time <= start:
            raise AppAPIError(
                status_code=422,
                code="INVALID_DATE_RANGE",
                message="end_time must be after start_time.",
            )
        await self._check_assignment_eligibility(
            organization_id=organization_id,
            driver_id=payload.driver_id,
            vehicle_id=payload.vehicle_id,
        )
        # Prevent overlapping ACTIVE/SCHEDULED assignments for same driver or vehicle
        conflict_driver = (
            await self._session.execute(
                select(VehicleAssignment.id).where(
                    VehicleAssignment.organization_id == organization_id,
                    VehicleAssignment.driver_id == payload.driver_id,
                    VehicleAssignment.assignment_status.in_(
                        [AssignmentStatus.ACTIVE.value, AssignmentStatus.SCHEDULED.value]
                    ),
                )
            )
        ).scalar_one_or_none()
        if conflict_driver is not None:
            raise AppAPIError(
                status_code=409,
                code="DRIVER_ASSIGNMENT_CONFLICT",
                message="Driver already has an active or scheduled assignment.",
            )
        conflict_vehicle = (
            await self._session.execute(
                select(VehicleAssignment.id).where(
                    VehicleAssignment.organization_id == organization_id,
                    VehicleAssignment.vehicle_id == payload.vehicle_id,
                    VehicleAssignment.assignment_status.in_(
                        [AssignmentStatus.ACTIVE.value, AssignmentStatus.SCHEDULED.value]
                    ),
                )
            )
        ).scalar_one_or_none()
        if conflict_vehicle is not None:
            raise AppAPIError(
                status_code=409,
                code="VEHICLE_ASSIGNMENT_CONFLICT",
                message="Vehicle already has an active or scheduled assignment.",
            )

        assignment = VehicleAssignment(
            organization_id=organization_id,
            driver_id=payload.driver_id,
            vehicle_id=payload.vehicle_id,
            assignment_status=payload.assignment_status,
            assigned_by=actor_user_id,
            start_time=start,
            end_time=payload.end_time,
            notes=payload.notes,
        )
        self._session.add(assignment)
        await self._session.commit()
        await self._session.refresh(assignment)
        return assignment

    async def reassign_driver(
        self,
        *,
        organization_id: uuid.UUID,
        assignment_id: uuid.UUID,
        new_driver_id: uuid.UUID,
        reason: str | None,
        actor_user_id: uuid.UUID,
    ) -> VehicleAssignment:
        old = (
            await self._session.execute(
                select(VehicleAssignment).where(
                    VehicleAssignment.id == assignment_id,
                    VehicleAssignment.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if old is None:
            raise AppAPIError(
                status_code=404, code="ASSIGNMENT_NOT_FOUND", message="Assignment not found."
            )
        await self._check_assignment_eligibility(
            organization_id=organization_id,
            driver_id=new_driver_id,
            vehicle_id=old.vehicle_id,
        )
        now = _utc_now()
        old.assignment_status = AssignmentStatus.COMPLETED.value
        old.completed_at = now
        old.end_time = now
        old.notes = reason or old.notes
        new_assign = VehicleAssignment(
            organization_id=organization_id,
            driver_id=new_driver_id,
            vehicle_id=old.vehicle_id,
            assignment_status=AssignmentStatus.ACTIVE.value,
            assigned_by=actor_user_id,
            start_time=now,
            notes=reason or "Reassigned driver",
        )
        self._session.add(new_assign)
        await self._session.commit()
        await self._session.refresh(new_assign)
        return new_assign

    # --- Maintenance ---

    async def create_maintenance(
        self,
        *,
        organization_id: uuid.UUID,
        payload: MaintenanceCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> VehicleMaintenanceRecord:
        await self.get_vehicle(organization_id=organization_id, vehicle_id=payload.vehicle_id)
        rec = VehicleMaintenanceRecord(
            organization_id=organization_id,
            vehicle_id=payload.vehicle_id,
            maintenance_type=payload.maintenance_type.value,
            maintenance_status=MaintenanceStatus.SCHEDULED.value,
            description=payload.description,
            scheduled_at=payload.scheduled_at,
            odometer_km=payload.odometer_km,
            service_provider=payload.service_provider,
            next_service_date=payload.next_service_date,
            created_by=actor_user_id,
        )
        self._session.add(rec)
        await self._session.commit()
        await self._session.refresh(rec)
        return rec

    async def start_maintenance(
        self, *, organization_id: uuid.UUID, maintenance_id: uuid.UUID
    ) -> VehicleMaintenanceRecord:
        rec = (
            await self._session.execute(
                select(VehicleMaintenanceRecord).where(
                    VehicleMaintenanceRecord.id == maintenance_id,
                    VehicleMaintenanceRecord.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if rec is None:
            raise AppAPIError(
                status_code=404, code="MAINTENANCE_NOT_FOUND", message="Maintenance not found."
            )
        rec.maintenance_status = MaintenanceStatus.IN_PROGRESS.value
        rec.started_at = _utc_now()
        vehicle = await self.get_vehicle(
            organization_id=organization_id, vehicle_id=rec.vehicle_id
        )
        if vehicle.operational_status != VehicleOperationalStatus.BREAKDOWN.value:
            vehicle.operational_status = VehicleOperationalStatus.UNDER_MAINTENANCE.value
        await self._session.commit()
        await self._session.refresh(rec)
        return rec

    async def complete_maintenance(
        self, *, organization_id: uuid.UUID, maintenance_id: uuid.UUID
    ) -> VehicleMaintenanceRecord:
        rec = (
            await self._session.execute(
                select(VehicleMaintenanceRecord).where(
                    VehicleMaintenanceRecord.id == maintenance_id,
                    VehicleMaintenanceRecord.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if rec is None:
            raise AppAPIError(
                status_code=404, code="MAINTENANCE_NOT_FOUND", message="Maintenance not found."
            )
        rec.maintenance_status = MaintenanceStatus.COMPLETED.value
        rec.completed_at = _utc_now()
        vehicle = await self.get_vehicle(
            organization_id=organization_id, vehicle_id=rec.vehicle_id
        )
        # Preserve BREAKDOWN if another blocking condition remains
        if vehicle.operational_status == VehicleOperationalStatus.UNDER_MAINTENANCE.value:
            vehicle.operational_status = VehicleOperationalStatus.AVAILABLE.value
        await self._session.commit()
        await self._session.refresh(rec)
        return rec

    # --- Location Events ---

    async def record_location(
        self,
        *,
        organization_id: uuid.UUID,
        vehicle_id: uuid.UUID,
        payload: LocationCreateRequest,
    ) -> VehicleLocationEvent:
        await self.get_vehicle(organization_id=organization_id, vehicle_id=vehicle_id)
        if payload.external_event_id:
            dup = (
                await self._session.execute(
                    select(VehicleLocationEvent.id).where(
                        VehicleLocationEvent.organization_id == organization_id,
                        VehicleLocationEvent.external_event_id == payload.external_event_id,
                    )
                )
            ).scalar_one_or_none()
            if dup is not None:
                raise AppAPIError(
                    status_code=409,
                    code="DUPLICATE_LOCATION_EVENT",
                    message="Location event with this external_event_id already exists.",
                )
        evt = VehicleLocationEvent(
            organization_id=organization_id,
            vehicle_id=vehicle_id,
            latitude=payload.latitude,
            longitude=payload.longitude,
            accuracy_meters=payload.accuracy_meters,
            speed_kph=payload.speed_kph,
            heading=payload.heading,
            recorded_at=payload.recorded_at,
            location_source=payload.location_source.value,
            external_event_id=payload.external_event_id,
        )
        self._session.add(evt)
        await self._session.commit()
        await self._session.refresh(evt)
        return evt

    async def get_latest_location(
        self, *, organization_id: uuid.UUID, vehicle_id: uuid.UUID
    ) -> VehicleLocationEvent | None:
        await self.get_vehicle(organization_id=organization_id, vehicle_id=vehicle_id)
        # ORDER BY recorded_at DESC guarantees out-of-order older events never overwrite latest
        return (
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

    # --- Fleet Summary ---

    async def get_summary(self, *, organization_id: uuid.UUID) -> FleetSummaryResponse:
        async def _count(stmt) -> int:
            return int((await self._session.execute(stmt)).scalar_one() or 0)

        total_drivers = await _count(
            select(func.count(Driver.id)).where(
                Driver.organization_id == organization_id, Driver.deleted_at.is_(None)
            )
        )
        active_drivers = await _count(
            select(func.count(Driver.id)).where(
                Driver.organization_id == organization_id,
                Driver.deleted_at.is_(None),
                Driver.administrative_status == DriverAdminStatus.ACTIVE.value,
            )
        )
        available_drivers = await _count(
            select(func.count(Driver.id)).where(
                Driver.organization_id == organization_id,
                Driver.deleted_at.is_(None),
                Driver.availability_status == DriverAvailabilityStatus.AVAILABLE.value,
            )
        )
        off_duty_drivers = await _count(
            select(func.count(Driver.id)).where(
                Driver.organization_id == organization_id,
                Driver.deleted_at.is_(None),
                Driver.availability_status == DriverAvailabilityStatus.OFF_DUTY.value,
            )
        )
        assigned_drivers = await _count(
            select(func.count(func.distinct(VehicleAssignment.driver_id))).where(
                VehicleAssignment.organization_id == organization_id,
                VehicleAssignment.assignment_status == AssignmentStatus.ACTIVE.value,
            )
        )

        total_vehicles = await _count(
            select(func.count(Vehicle.id)).where(
                Vehicle.organization_id == organization_id, Vehicle.deleted_at.is_(None)
            )
        )
        available_vehicles = await _count(
            select(func.count(Vehicle.id)).where(
                Vehicle.organization_id == organization_id,
                Vehicle.deleted_at.is_(None),
                Vehicle.operational_status == VehicleOperationalStatus.AVAILABLE.value,
            )
        )
        assigned_vehicles = await _count(
            select(func.count(func.distinct(VehicleAssignment.vehicle_id))).where(
                VehicleAssignment.organization_id == organization_id,
                VehicleAssignment.assignment_status == AssignmentStatus.ACTIVE.value,
            )
        )
        under_maint = await _count(
            select(func.count(Vehicle.id)).where(
                Vehicle.organization_id == organization_id,
                Vehicle.deleted_at.is_(None),
                Vehicle.operational_status == VehicleOperationalStatus.UNDER_MAINTENANCE.value,
            )
        )
        breakdown = await _count(
            select(func.count(Vehicle.id)).where(
                Vehicle.organization_id == organization_id,
                Vehicle.deleted_at.is_(None),
                Vehicle.operational_status == VehicleOperationalStatus.BREAKDOWN.value,
            )
        )
        active_assignments = await _count(
            select(func.count(VehicleAssignment.id)).where(
                VehicleAssignment.organization_id == organization_id,
                VehicleAssignment.assignment_status == AssignmentStatus.ACTIVE.value,
            )
        )
        total_depots = await _count(
            select(func.count(Depot.id)).where(
                Depot.organization_id == organization_id, Depot.deleted_at.is_(None)
            )
        )
        total_warehouses = await _count(
            select(func.count(Warehouse.id)).where(
                Warehouse.organization_id == organization_id, Warehouse.deleted_at.is_(None)
            )
        )

        return FleetSummaryResponse(
            total_drivers=total_drivers,
            active_drivers=active_drivers,
            available_drivers=available_drivers,
            assigned_drivers=assigned_drivers,
            off_duty_drivers=off_duty_drivers,
            total_vehicles=total_vehicles,
            available_vehicles=available_vehicles,
            assigned_vehicles=assigned_vehicles,
            vehicles_under_maintenance=under_maint,
            vehicles_breakdown=breakdown,
            active_assignments=active_assignments,
            total_depots=total_depots,
            total_warehouses=total_warehouses,
        )
