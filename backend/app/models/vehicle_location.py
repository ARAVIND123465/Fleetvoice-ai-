"""Vehicle location history events (supports deduplication & out-of-order ingestion)."""

import uuid
from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class LocationSource(StrEnum):
    MANUAL = "MANUAL"
    SIMULATED = "SIMULATED"
    GPS_PROVIDER = "GPS_PROVIDER"
    MOBILE_APPLICATION = "MOBILE_APPLICATION"
    AUTHORIZED_WORKFLOW = "AUTHORIZED_WORKFLOW"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class VehicleLocationEvent(Base):
    __tablename__ = "vehicle_location_events"
    __table_args__ = (
        ForeignKeyConstraint(
            ["organization_id", "vehicle_id"],
            ["vehicles.organization_id", "vehicles.id"],
            name="fk_location_events_org_vehicle",
            ondelete="CASCADE",
        ),
        UniqueConstraint(
            "organization_id",
            "external_event_id",
            name="uq_location_events_org_ext_id",
        ),
        CheckConstraint("latitude >= -90 AND latitude <= 90", name="valid_latitude"),
        CheckConstraint("longitude >= -180 AND longitude <= 180", name="valid_longitude"),
        Index(
            "ix_location_events_org_vehicle_recorded",
            "organization_id",
            "vehicle_id",
            "recorded_at",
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
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    accuracy_meters: Mapped[float | None] = mapped_column(Float, nullable=True)
    speed_kph: Mapped[float | None] = mapped_column(Float, nullable=True)
    heading: Mapped[float | None] = mapped_column(Float, nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    location_source: Mapped[str] = mapped_column(
        String(30), nullable=False, default=LocationSource.SIMULATED.value
    )
    external_event_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
