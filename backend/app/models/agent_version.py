"""Immutable version snapshots for VoiceAgents with optimistic locking."""

import uuid
from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AgentVersionStatus(StrEnum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    ARCHIVED = "ARCHIVED"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class AgentVersion(Base):
    """Published versions remain immutable so historical calls stay traceable."""

    __tablename__ = "agent_versions"
    __table_args__ = (
        UniqueConstraint("agent_id", "version_number", name="uq_agent_versions_agent_ver"),
        UniqueConstraint("organization_id", "id", name="uq_agent_versions_org_id"),
        ForeignKeyConstraint(
            ["organization_id", "agent_id"],
            ["voice_agents.organization_id", "voice_agents.id"],
            name="fk_agent_versions_org_agent",
            ondelete="CASCADE",
        ),
        CheckConstraint(
            "version_status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')",
            name="valid_version_status",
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
        index=True,
    )
    agent_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False, index=True)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    version_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=AgentVersionStatus.DRAFT.value
    )
    tone: Mapped[str] = mapped_column(String(30), nullable=False, default="PROFESSIONAL")
    system_prompt: Mapped[str] = mapped_column(Text, nullable=False, default="")
    greeting_message: Mapped[str] = mapped_column(Text, nullable=False, default="")
    closing_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    fallback_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    llm_provider: Mapped[str] = mapped_column(String(40), nullable=False, default="gemini")
    llm_model: Mapped[str] = mapped_column(String(80), nullable=False, default="gemini-2.5-flash")
    temperature: Mapped[float] = mapped_column(Float, nullable=False, default=0.3)
    maximum_response_tokens: Mapped[int] = mapped_column(Integer, nullable=False, default=512)
    maximum_call_duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=300)
    interruption_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    silence_timeout_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    change_summary: Mapped[str | None] = mapped_column(String(300), nullable=True)
    revision: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    created_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    published_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
