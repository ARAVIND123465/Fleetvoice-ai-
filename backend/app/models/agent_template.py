"""Reusable VoiceAgent templates (contain zero private org data or credentials)."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import JSON, Boolean, DateTime, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utc_now() -> datetime:
    return datetime.now(UTC)


class AgentTemplate(Base):
    __tablename__ = "agent_templates"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(80), nullable=False, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(String(400), nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    suggested_instructions: Mapped[str] = mapped_column(Text, nullable=False)
    suggested_greeting: Mapped[str] = mapped_column(Text, nullable=False)
    suggested_tools: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    default_tone: Mapped[str] = mapped_column(String(30), nullable=False, default="PROFESSIONAL")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
