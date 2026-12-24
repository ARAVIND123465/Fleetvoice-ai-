"""SQLAlchemy 2.x OrganizationSettings model (1:1 tenant configuration)."""

import uuid
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.organization import Organization


def _utc_now() -> datetime:
    return datetime.now(UTC)


def default_preferred_languages() -> list[str]:
    return ["en-IN"]


def default_business_hours() -> dict[str, Any]:
    return {"start": "09:00", "end": "18:00"}


def default_weekend_configuration() -> list[str]:
    return ["sunday"]


class OrganizationSettings(Base):
    """Per-organization voice, localization, notification, and safety defaults."""

    __tablename__ = "organization_settings"
    __table_args__ = (
        CheckConstraint(
            "default_voice_language IN ('en-IN', 'ta-IN', 'hi-IN', 'kn-IN')",
            name="valid_default_voice_language",
        ),
        CheckConstraint(
            "maximum_call_duration_seconds >= 30 AND maximum_call_duration_seconds <= 3600",
            name="valid_max_call_duration",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        unique=True,
        index=True,
    )

    preferred_languages: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=default_preferred_languages,
    )
    default_voice_language: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        default="en-IN",
    )
    default_country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="IN")
    date_format: Mapped[str] = mapped_column(String(20), nullable=False, default="YYYY-MM-DD")
    time_format: Mapped[str] = mapped_column(String(10), nullable=False, default="24h")
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")

    business_hours: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        nullable=False,
        default=default_business_hours,
    )
    weekend_configuration: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=default_weekend_configuration,
    )

    email_notifications_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    sms_notifications_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    whatsapp_notifications_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    ai_voice_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    # Safe defaults: call recording OFF, human approval ON
    call_recording_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    human_approval_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    maximum_call_duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=300)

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

    organization: Mapped["Organization"] = relationship(
        "Organization",
        back_populates="settings",
    )
