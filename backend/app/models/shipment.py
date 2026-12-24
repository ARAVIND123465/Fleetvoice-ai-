"""Tenant-scoped Shipment and concurrency-safe ShipmentNumberCounter models."""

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
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ShipmentType(StrEnum):
    FULL_TRUCK_LOAD = "FULL_TRUCK_LOAD"
    PART_TRUCK_LOAD = "PART_TRUCK_LOAD"
    EXPRESS_DELIVERY = "EXPRESS_DELIVERY"
    LAST_MILE_DELIVERY = "LAST_MILE_DELIVERY"
    REVERSE_LOGISTICS = "REVERSE_LOGISTICS"
    INTERCITY_TRANSPORT = "INTERCITY_TRANSPORT"
    OTHER = "OTHER"


class ShipmentPriority(StrEnum):
    LOW = "LOW"
    NORMAL = "NORMAL"
    HIGH = "HIGH"
    URGENT = "URGENT"
    CRITICAL = "CRITICAL"


class ShipmentStatus(StrEnum):
    CREATED = "CREATED"
    ASSIGNED = "ASSIGNED"
    READY_FOR_PICKUP = "READY_FOR_PICKUP"
    PICKED_UP = "PICKED_UP"
    IN_TRANSIT = "IN_TRANSIT"
    AT_WAREHOUSE = "AT_WAREHOUSE"
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"
    DELIVERED = "DELIVERED"
    DELIVERY_FAILED = "DELIVERY_FAILED"
    RETURN_IN_TRANSIT = "RETURN_IN_TRANSIT"
    RETURNED = "RETURNED"
    CANCELLED = "CANCELLED"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class ShipmentNumberCounter(Base):
    """Per-organization monotonic sequence avoiding `SELECT MAX + 1` races."""

    __tablename__ = "shipment_number_counters"

    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        primary_key=True,
    )
    last_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Shipment(Base):
    __tablename__ = "shipments"
    __table_args__ = (
        UniqueConstraint("organization_id", "shipment_number", name="uq_shipments_org_number"),
        UniqueConstraint("organization_id", "id", name="uq_shipments_org_id"),
        ForeignKeyConstraint(
            ["organization_id", "customer_id"],
            ["customers.organization_id", "customers.id"],
            name="fk_shipments_org_customer",
            ondelete="RESTRICT",
        ),
        CheckConstraint("package_count > 0", name="positive_package_count"),
        Index("ix_shipments_org_status", "organization_id", "shipment_status"),
        Index("ix_shipments_org_customer", "organization_id", "customer_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    shipment_number: Mapped[str] = mapped_column(String(64), nullable=False)
    external_reference: Mapped[str | None] = mapped_column(String(100), nullable=True)
    customer_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    shipment_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default=ShipmentType.FULL_TRUCK_LOAD.value
    )
    shipment_status: Mapped[str] = mapped_column(
        String(30), nullable=False, default=ShipmentStatus.CREATED.value
    )
    priority: Mapped[str] = mapped_column(
        String(20), nullable=False, default=ShipmentPriority.NORMAL.value
    )
    cargo_description: Mapped[str | None] = mapped_column(String(400), nullable=True)
    package_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    total_weight_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_volume_m3: Mapped[float | None] = mapped_column(Float, nullable=True)

    scheduled_pickup_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    actual_pickup_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    promised_delivery_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    original_eta: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    current_eta: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_delivery_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    special_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    updated_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    revision: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    archived_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
