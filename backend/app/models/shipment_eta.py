"""ShipmentETAHistory model preserving original_eta & proposal/confirmation workflow."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, ForeignKeyConstraint, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utc_now() -> datetime:
    return datetime.now(UTC)


class ShipmentETAHistory(Base):
    __tablename__ = "shipment_eta_history"
    __table_args__ = (
        ForeignKeyConstraint(
            ["organization_id", "shipment_id"],
            ["shipments.organization_id", "shipments.id"],
            name="fk_ship_eta_org_shipment",
            ondelete="CASCADE",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    shipment_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False, index=True)
    previous_eta: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    proposed_eta: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revised_eta: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    eta_source: Mapped[str] = mapped_column(String(40), nullable=False, default="MANUAL_UPDATE")
    change_reason: Mapped[str | None] = mapped_column(String(300), nullable=True)
    delay_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    confirmation_status: Mapped[str] = mapped_column(String(20), nullable=False, default="PROPOSED")
    proposed_by: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    confirmed_by: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
