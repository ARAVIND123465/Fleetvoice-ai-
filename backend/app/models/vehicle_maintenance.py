"""Vehicle maintenance records restricting vehicle assignments while active."""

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
    String,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class MaintenanceType(StrEnum):
    ROUTINE_SERVICE = "ROUTINE_SERVICE"
    ENGINE_REPAIR = "ENGINE_REPAIR"
    TYRE_REPLACEMENT = "TYRE_REPLACEMENT"
    BATTERY_SERVICE = "BATTERY_SERVICE"
    BRAKE_SERVICE = "BRAKE_SERVICE"
    BREAKDOWN_REPAIR = "BREAKDOWN_REPAIR"
    INSPECTION = "INSPECTION"
    OTHER = "OTHER"


class MaintenanceStatus(StrEnum):
    SCHEDULED = "SCHEDULED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class VehicleMaintenanceRecord(Base):
    __tablename__ = "vehicle_maintenance_records"
    __table_args__ = (
        ForeignKeyConstraint(
            ["organization_id", "vehicle_id"],
            ["vehicles.organization_id", "vehicles.id"],
            name="fk_maintenance_org_vehicle",
            ondelete="CASCADE",
        ),
        CheckConstraint(
            "maintenance_status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')",
            name="valid_maintenance_status",
        ),
        Index(
            "ix_maintenance_org_vehicle_status",
            "organization_id",
            "vehicle_id",
            "maintenance_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    vehicle_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    maintenance_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default=MaintenanceType.ROUTINE_SERVICE.value
    )
    maintenance_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=MaintenanceStatus.SCHEDULED.value
    )
    description: Mapped[str | None] = mapped_column(String(400), nullable=True)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    odometer_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    service_provider: Mapped[str | None] = mapped_column(String(160), nullable=True)
    next_service_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )
