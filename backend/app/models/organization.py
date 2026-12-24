"""SQLAlchemy 2.x Organization model implementing multi-tenant root entity."""

import uuid
from datetime import UTC, datetime
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Index, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.organization_settings import OrganizationSettings


class OrganizationStatus(StrEnum):
    """Organization lifecycle statuses."""

    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"
    ARCHIVED = "ARCHIVED"


class OnboardingStatus(StrEnum):
    """Organization onboarding progression statuses."""

    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class Organization(Base):
    """Tenant root entity representing one logistics company."""

    __tablename__ = "organizations"
    __table_args__ = (
        CheckConstraint(
            "status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED')",
            name="valid_status",
        ),
        CheckConstraint(
            "onboarding_status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')",
            name="valid_onboarding_status",
        ),
        CheckConstraint(
            "default_language IN ('en-IN', 'ta-IN', 'hi-IN', 'kn-IN')",
            name="valid_default_language",
        ),
        Index("ix_organizations_status", "status"),
        Index("ix_organizations_deleted_at", "deleted_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), nullable=False, unique=True, index=True)
    legal_name: Mapped[str | None] = mapped_column(String(240), nullable=True)
    business_type: Mapped[str | None] = mapped_column(String(80), nullable=True)
    business_email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    business_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    address_line_1: Mapped[str | None] = mapped_column(String(200), nullable=True)
    address_line_2: Mapped[str | None] = mapped_column(String(200), nullable=True)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="IN")
    postal_code: Mapped[str | None] = mapped_column(String(20), nullable=True)

    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="Asia/Kolkata")
    default_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en-IN")
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=OrganizationStatus.ACTIVE.value,
    )
    onboarding_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=OnboardingStatus.NOT_STARTED.value,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utc_now,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=_utc_now,
        onupdate=_utc_now,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    settings: Mapped["OrganizationSettings"] = relationship(
        "OrganizationSettings",
        back_populates="organization",
        uselist=False,
        cascade="all, delete-orphan",
    )
