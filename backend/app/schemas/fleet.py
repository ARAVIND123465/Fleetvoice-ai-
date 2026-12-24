"""Pydantic V2 schemas for Fleet Management (Depots, Warehouses, Drivers, Vehicles, etc.)."""

import uuid
from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.driver import (
    DriverAdminStatus,
    DriverAvailabilityStatus,
    EmploymentType,
)
from app.models.vehicle import (
    FuelType,
    OwnershipType,
    VehicleOperationalStatus,
    VehicleType,
)
from app.models.vehicle_assignment import AssignmentStatus
from app.models.vehicle_location import LocationSource
from app.models.vehicle_maintenance import MaintenanceStatus, MaintenanceType
from app.models.warehouse import WarehouseType

LANG_CODE = Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"]


def mask_phone_number(phone: str | None) -> str | None:
    """Mask driver phone number for general list responses (e.g. ******3210)."""
    if not phone:
        return None
    cleaned = phone.strip()
    if len(cleaned) <= 4:
        return "*" * len(cleaned)
    return ("*" * (len(cleaned) - 4)) + cleaned[-4:]


class DepotCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    depot_code: str = Field(..., min_length=2, max_length=40)
    name: str = Field(..., min_length=2, max_length=160)
    address: str | None = Field(default=None, max_length=300)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country_code: str = Field(default="IN", min_length=2, max_length=2)
    postal_code: str | None = Field(default=None, max_length=20)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    contact_name: str | None = Field(default=None, max_length=120)
    contact_phone: str | None = Field(default=None, max_length=32)
    contact_email: EmailStr | None = None
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    operating_hours: dict[str, Any] | None = None


class DepotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    depot_code: str
    name: str
    city: str | None = None
    state: str | None = None
    country_code: str
    latitude: float | None = None
    longitude: float | None = None
    status: str
    created_at: datetime


class WarehouseCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    warehouse_code: str = Field(..., min_length=2, max_length=40)
    name: str = Field(..., min_length=2, max_length=160)
    warehouse_type: WarehouseType = WarehouseType.DISTRIBUTION_CENTER
    associated_depot_id: uuid.UUID | None = None
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    total_docks: int = Field(default=0, ge=0, le=500)


class WarehouseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    warehouse_code: str
    name: str
    warehouse_type: str
    associated_depot_id: uuid.UUID | None = None
    city: str | None = None
    total_docks: int
    status: str
    created_at: datetime


class DriverCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    driver_code: str = Field(..., min_length=2, max_length=40)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    phone_number: str | None = Field(default=None, max_length=32)
    alternate_phone_number: str | None = Field(default=None, max_length=32)
    email: EmailStr | None = None
    preferred_language: LANG_CODE = "en-IN"
    secondary_language: LANG_CODE | None = None
    employment_type: EmploymentType = EmploymentType.FULL_TIME
    home_depot_id: uuid.UUID | None = None
    administrative_status: DriverAdminStatus = DriverAdminStatus.ACTIVE
    availability_status: DriverAvailabilityStatus = DriverAvailabilityStatus.AVAILABLE
    joining_date: date | None = None


class DriverUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    phone_number: str | None = Field(default=None, max_length=32)
    preferred_language: LANG_CODE | None = None
    secondary_language: LANG_CODE | None = None
    home_depot_id: uuid.UUID | None = None


class DriverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    driver_code: str
    first_name: str
    last_name: str | None = None
    display_name: str
    phone_number: str | None = None
    preferred_language: str
    secondary_language: str | None = None
    employment_type: str
    home_depot_id: uuid.UUID | None = None
    administrative_status: str
    availability_status: str
    created_at: datetime


class DriverStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: DriverAdminStatus
    reason: str | None = Field(default=None, max_length=300)


class DriverAvailabilityUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    availability_status: DriverAvailabilityStatus
    reason: str | None = Field(default=None, max_length=300)


class VehicleCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_code: str = Field(..., min_length=2, max_length=40)
    registration_number: str = Field(..., min_length=4, max_length=40)
    vehicle_type: VehicleType = VehicleType.HEAVY_TRUCK
    manufacturer: str | None = Field(default=None, max_length=80)
    model_name: str | None = Field(default=None, max_length=80)
    manufacturing_year: int | None = Field(default=None, ge=1980, le=2035)
    fuel_type: FuelType = FuelType.DIESEL
    ownership_type: OwnershipType = OwnershipType.OWNED
    capacity_kg: float | None = Field(default=None, gt=0)
    capacity_volume_m3: float | None = Field(default=None, gt=0)
    home_depot_id: uuid.UUID | None = None
    operational_status: VehicleOperationalStatus = VehicleOperationalStatus.AVAILABLE
    odometer_km: float = Field(default=0.0, ge=0.0)
    last_service_date: date | None = None
    next_service_date: date | None = None


class VehicleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_type: VehicleType | None = None
    capacity_kg: float | None = Field(default=None, gt=0)
    odometer_km: float | None = Field(default=None, ge=0.0)
    home_depot_id: uuid.UUID | None = None
    next_service_date: date | None = None


class VehicleStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    operational_status: VehicleOperationalStatus


class VehicleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    vehicle_code: str
    registration_number: str
    normalized_registration_number: str
    vehicle_type: str
    fuel_type: str
    ownership_type: str
    capacity_kg: float | None = None
    home_depot_id: uuid.UUID | None = None
    operational_status: str
    odometer_km: float
    created_at: datetime


class AssignmentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    driver_id: uuid.UUID
    vehicle_id: uuid.UUID
    assignment_status: Literal["SCHEDULED", "ACTIVE"] = "ACTIVE"
    start_time: datetime | None = None
    end_time: datetime | None = None
    notes: str | None = Field(default=None, max_length=400)


class AssignmentReassignRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    new_driver_id: uuid.UUID
    reason: str | None = Field(default=None, max_length=300)


class AssignmentCancelRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: str | None = Field(default=None, max_length=300)


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    driver_id: uuid.UUID
    vehicle_id: uuid.UUID
    assignment_status: AssignmentStatus
    start_time: datetime
    end_time: datetime | None = None
    completed_at: datetime | None = None
    cancellation_reason: str | None = None
    created_at: datetime


class MaintenanceCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_id: uuid.UUID
    maintenance_type: MaintenanceType = MaintenanceType.ROUTINE_SERVICE
    description: str | None = Field(default=None, max_length=400)
    scheduled_at: datetime | None = None
    odometer_km: float | None = Field(default=None, ge=0.0)
    service_provider: str | None = Field(default=None, max_length=160)
    next_service_date: date | None = None


class MaintenanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    vehicle_id: uuid.UUID
    maintenance_type: str
    maintenance_status: MaintenanceStatus
    description: str | None = None
    scheduled_at: datetime | None = None
    started_at: datetime | None = None
    completed_at: datetime | None = None
    odometer_km: float | None = None
    created_at: datetime


class LocationCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    accuracy_meters: float | None = Field(default=None, ge=0.0)
    speed_kph: float | None = Field(default=None, ge=0.0)
    heading: float | None = Field(default=None, ge=0.0, le=360.0)
    recorded_at: datetime
    location_source: LocationSource = LocationSource.SIMULATED
    external_event_id: str | None = Field(default=None, max_length=120)


class LocationEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    vehicle_id: uuid.UUID
    latitude: float
    longitude: float
    accuracy_meters: float | None = None
    speed_kph: float | None = None
    heading: float | None = None
    recorded_at: datetime
    location_source: str
    external_event_id: str | None = None
    is_stale: bool = False


class FleetSummaryResponse(BaseModel):
    total_drivers: int
    active_drivers: int
    available_drivers: int
    assigned_drivers: int
    off_duty_drivers: int
    total_vehicles: int
    available_vehicles: int
    assigned_vehicles: int
    vehicles_under_maintenance: int
    vehicles_breakdown: int
    active_assignments: int
    total_depots: int
    total_warehouses: int
