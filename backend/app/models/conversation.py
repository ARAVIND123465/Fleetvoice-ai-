"""Conversation, CallSession, and ConversationParticipant SQLAlchemy 2.x models."""

import uuid
from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ExecutionMode(StrEnum):
    PUBLIC_DEMO = "PUBLIC_DEMO"
    INTERNAL_TEST = "INTERNAL_TEST"
    PRODUCTION = "PRODUCTION"


class CallStatus(StrEnum):
    CREATED = "CREATED"
    CONNECTING = "CONNECTING"
    CONNECTED = "CONNECTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    DISCONNECTED = "DISCONNECTED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"
    NO_ANSWER = "NO_ANSWER"


def _utc_now() -> datetime:
    return datetime.now(UTC)


class Conversation(Base):
    """Tenant-scoped conversation header (PUBLIC_DEMO strictly isolated with nullable org_id)."""

    __tablename__ = "conversations"
    __table_args__ = (
        UniqueConstraint("organization_id", "conversation_reference", name="uq_conv_org_ref"),
        UniqueConstraint("organization_id", "id", name="uq_conv_org_id"),
        CheckConstraint(
            "execution_mode IN ('PUBLIC_DEMO', 'INTERNAL_TEST', 'PRODUCTION')",
            name="valid_execution_mode",
        ),
        CheckConstraint(
            "(execution_mode = 'PUBLIC_DEMO' AND organization_id IS NULL) OR "
            "(execution_mode <> 'PUBLIC_DEMO' AND organization_id IS NOT NULL)",
            name="demo_org_isolation",
        ),
        Index("ix_conversations_org_started", "organization_id", "started_at"),
        Index("ix_conversations_retention", "retention_expires_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    conversation_reference: Mapped[str] = mapped_column(String(80), nullable=False)
    voice_agent_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    agent_version_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    driver_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    customer_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    shipment_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)

    conversation_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default="GENERAL_ENQUIRY"
    )
    conversation_channel: Mapped[str] = mapped_column(
        String(30), nullable=False, default="BROWSER_VOICE"
    )
    execution_mode: Mapped[str] = mapped_column(
        String(20), nullable=False, default=ExecutionMode.PRODUCTION.value
    )
    primary_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en-IN")
    conversation_status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="IN_PROGRESS"
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )
    retention_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class CallSession(Base):
    __tablename__ = "call_sessions"
    __table_args__ = (
        UniqueConstraint("organization_id", "session_reference", name="uq_call_sess_org_ref"),
        ForeignKeyConstraint(
            ["conversation_id"],
            ["conversations.id"],
            name="fk_call_sessions_conv",
            ondelete="CASCADE",
        ),
        Index("ix_call_sessions_org_started", "organization_id", "connection_started_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), nullable=False, index=True
    )
    session_reference: Mapped[str] = mapped_column(String(80), nullable=False)
    provider_session_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    call_direction: Mapped[str] = mapped_column(String(20), nullable=False, default="INBOUND")
    call_channel: Mapped[str] = mapped_column(String(30), nullable=False, default="BROWSER_VOICE")
    call_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=CallStatus.CREATED.value
    )
    connection_started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    connected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    disconnect_reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    selected_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en-IN")
    detected_language: Mapped[str | None] = mapped_column(String(10), nullable=True)
    stt_provider: Mapped[str | None] = mapped_column(String(40), nullable=True, default="elevenlabs")
    llm_provider: Mapped[str | None] = mapped_column(String(40), nullable=True, default="gemini")
    tts_provider: Mapped[str | None] = mapped_column(String(40), nullable=True, default="elevenlabs")
    recording_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    transcript_storage_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )


class ConversationParticipant(Base):
    __tablename__ = "conversation_participants"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    participant_type: Mapped[str] = mapped_column(String(30), nullable=False)
    user_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    driver_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    customer_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    voice_agent_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    display_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    preferred_language: Mapped[str | None] = mapped_column(String(10), nullable=True)
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
