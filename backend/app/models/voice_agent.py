"""SQLAlchemy 2.x VoiceAgent model with tenant-scoped unique slug & lifecycle statuses."""

import uuid
from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AgentCategory(StrEnum):
    DRIVER_CHECK_IN = "DRIVER_CHECK_IN"
    SHIPMENT_TRACKING = "SHIPMENT_TRACKING"
    DELIVERY_DELAY = "DELIVERY_DELAY"
    VEHICLE_BREAKDOWN = "VEHICLE_BREAKDOWN"
    WAREHOUSE_COORDINATION = "WAREHOUSE_COORDINATION"
    CUSTOMER_SUPPORT = "CUSTOMER_SUPPORT"
    FREIGHT_BOOKING = "FREIGHT_BOOKING"
    DELIVERY_CONFIRMATION = "DELIVERY_CONFIRMATION"
    CUSTOM = "CUSTOM"


class AgentStatus(StrEnum):
    DRAFT = "DRAFT"
    ACTIVE = "ACTIVE"
    PAUSED = "PAUSED"
    ARCHIVED = "ARCHIVED"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class VoiceAgent(Base):
    """Tenant-owned AI voice agent header pointing to draft and immutable published versions."""

    __tablename__ = "voice_agents"
    __table_args__ = (
        UniqueConstraint("organization_id", "slug", name="uq_voice_agents_org_slug"),
        UniqueConstraint("organization_id", "id", name="uq_voice_agents_org_id"),
        CheckConstraint(
            "status IN ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED')",
            name="valid_status",
        ),
        Index("ix_voice_agents_org_status", "organization_id", "status"),
        Index("ix_voice_agents_deleted_at", "deleted_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str | None] = mapped_column(String(400), nullable=True)
    agent_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default=AgentCategory.CUSTOM.value
    )
    agent_category: Mapped[str] = mapped_column(
        String(40), nullable=False, default=AgentCategory.CUSTOM.value
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default=AgentStatus.DRAFT.value)

    # Managed transactionally by VoiceAgentService to avoid circular FK deadlock during creation
    current_draft_version_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), nullable=True
    )
    published_version_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), nullable=True
    )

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
