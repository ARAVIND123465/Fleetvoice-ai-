"""Tenant-scoped Driver model (kept separate from application login Users)."""

import uuid
from datetime import UTC, date, datetime
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class EmploymentType(StrEnum):
    FULL_TIME = "FULL_TIME"
    CONTRACT = "CONTRACT"
    TEMPORARY = "TEMPORARY"
    THIRD_PARTY = "THIRD_PARTY"


class DriverAdminStatus(StrEnum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"
    ARCHIVED = "ARCHIVED"


class DriverAvailabilityStatus(StrEnum):
    AVAILABLE = "AVAILABLE"
    OFF_DUTY = "OFF_DUTY"
    ON_LEAVE = "ON_LEAVE"
    UNAVAILABLE = "UNAVAILABLE"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class Driver(Base):
    __tablename__ = "drivers"
    __table_args__ = (
        UniqueConstraint("organization_id", "driver_code", name="uq_drivers_org_code"),
        UniqueConstraint("organization_id", "id", name="uq_drivers_org_id"),
        ForeignKeyConstraint(
            ["organization_id", "home_depot_id"],
            ["depots.organization_id", "depots.id"],
            name="fk_drivers_org_depot",
            ondelete="SET NULL",
        ),
        CheckConstraint(
            "administrative_status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED')",
            name="valid_admin_status",
        ),
        CheckConstraint(
            "availability_status IN ('AVAILABLE', 'OFF_DUTY', 'ON_LEAVE', 'UNAVAILABLE')",
            name="valid_availability_status",
        ),
        Index("ix_drivers_org_status", "organization_id", "administrative_status"),
        Index("ix_drivers_deleted_at", "deleted_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    driver_code: Mapped[str] = mapped_column(String(40), nullable=False)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    display_name: Mapped[str] = mapped_column(String(180), nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    alternate_phone_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en-IN")
    secondary_language: Mapped[str | None] = mapped_column(String(10), nullable=True)
    employment_type: Mapped[str] = mapped_column(
        String(30), nullable=False, default=EmploymentType.FULL_TIME.value
    )
    home_depot_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    administrative_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=DriverAdminStatus.ACTIVE.value
    )
    availability_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=DriverAvailabilityStatus.AVAILABLE.value
    )
    joining_date: Mapped[date | None] = mapped_column(Date, nullable=True)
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
