"""Tenant-scoped Vehicle model with normalized registration matching."""

import re
import uuid
from datetime import UTC, date, datetime
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class VehicleType(StrEnum):
    MINI_TRUCK = "MINI_TRUCK"
    LIGHT_COMMERCIAL_VEHICLE = "LIGHT_COMMERCIAL_VEHICLE"
    MEDIUM_TRUCK = "MEDIUM_TRUCK"
    HEAVY_TRUCK = "HEAVY_TRUCK"
    CONTAINER_TRUCK = "CONTAINER_TRUCK"
    TRAILER = "TRAILER"
    REFRIGERATED_TRUCK = "REFRIGERATED_TRUCK"
    DELIVERY_VAN = "DELIVERY_VAN"
    OTHER = "OTHER"


class FuelType(StrEnum):
    DIESEL = "DIESEL"
    PETROL = "PETROL"
    CNG = "CNG"
    ELECTRIC = "ELECTRIC"
    HYBRID = "HYBRID"
    OTHER = "OTHER"


class OwnershipType(StrEnum):
    OWNED = "OWNED"
    LEASED = "LEASED"
    CONTRACTED = "CONTRACTED"
    THIRD_PARTY = "THIRD_PARTY"


class VehicleOperationalStatus(StrEnum):
    AVAILABLE = "AVAILABLE"
    UNDER_MAINTENANCE = "UNDER_MAINTENANCE"
    BREAKDOWN = "BREAKDOWN"
    OUT_OF_SERVICE = "OUT_OF_SERVICE"
    ARCHIVED = "ARCHIVED"


def normalize_registration_number(value: str) -> str:
    """Normalize `TN 38 AB 1234` / `tn 38 ab 1234` -> `TN38AB1234` for duplicate detection."""
    return re.sub(r"[^A-Z0-9]", "", value.strip().upper())


def _utc_now() -> datetime:
    return datetime.now(UTC)


class Vehicle(Base):
    __tablename__ = "vehicles"
    __table_args__ = (
        UniqueConstraint("organization_id", "vehicle_code", name="uq_vehicles_org_code"),
        UniqueConstraint(
            "organization_id",
            "normalized_registration_number",
            name="uq_vehicles_org_reg",
        ),
        UniqueConstraint("organization_id", "id", name="uq_vehicles_org_id"),
        ForeignKeyConstraint(
            ["organization_id", "home_depot_id"],
            ["depots.organization_id", "depots.id"],
            name="fk_vehicles_org_depot",
            ondelete="SET NULL",
        ),
        CheckConstraint(
            "operational_status IN ('AVAILABLE', 'UNDER_MAINTENANCE', 'BREAKDOWN', "
            "'OUT_OF_SERVICE', 'ARCHIVED')",
            name="valid_operational_status",
        ),
        CheckConstraint("odometer_km >= 0", name="non_negative_odometer"),
        Index("ix_vehicles_org_status", "organization_id", "operational_status"),
        Index("ix_vehicles_deleted_at", "deleted_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    vehicle_code: Mapped[str] = mapped_column(String(40), nullable=False)
    registration_number: Mapped[str] = mapped_column(String(40), nullable=False)
    normalized_registration_number: Mapped[str] = mapped_column(String(32), nullable=False)
    vehicle_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default=VehicleType.HEAVY_TRUCK.value
    )
    manufacturer: Mapped[str | None] = mapped_column(String(80), nullable=True)
    model_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    manufacturing_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fuel_type: Mapped[str] = mapped_column(
        String(20), nullable=False, default=FuelType.DIESEL.value
    )
    ownership_type: Mapped[str] = mapped_column(
        String(20), nullable=False, default=OwnershipType.OWNED.value
    )
    capacity_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    capacity_volume_m3: Mapped[float | None] = mapped_column(Float, nullable=True)
    home_depot_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    operational_status: Mapped[str] = mapped_column(
        String(30), nullable=False, default=VehicleOperationalStatus.AVAILABLE.value
    )
    odometer_km: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    last_service_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    next_service_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    updated_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )
    archived_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
