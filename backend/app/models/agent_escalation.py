"""Version-scoped escalation rules for VoiceAgents."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, ForeignKeyConstraint, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utc_now() -> datetime:
    return datetime.now(UTC)


class AgentEscalation(Base):
    __tablename__ = "agent_escalations"
    __table_args__ = (
        ForeignKeyConstraint(
            ["organization_id", "agent_version_id"],
            ["agent_versions.organization_id", "agent_versions.id"],
            name="fk_agent_escalations_org_version",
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
    agent_version_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), nullable=False, unique=True, index=True
    )
    human_escalation_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    max_clarification_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    escalate_on_repeated_stt_failure: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )
    escalate_on_human_request: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    escalate_on_breakdown: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    escalate_on_provider_failure: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )
    target_role_slug: Mapped[str] = mapped_column(String(80), nullable=False, default="dispatcher")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
