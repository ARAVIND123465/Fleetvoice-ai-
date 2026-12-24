"""Version-scoped VoiceConfiguration (no API keys or invented voice IDs)."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    ForeignKeyConstraint,
    String,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utc_now() -> datetime:
    return datetime.now(UTC)


class VoiceConfiguration(Base):
    """Stores ElevenLabs/speech synthesis parameters scoped to one AgentVersion."""

    __tablename__ = "voice_configurations"
    __table_args__ = (
        ForeignKeyConstraint(
            ["organization_id", "agent_version_id"],
            ["agent_versions.organization_id", "agent_versions.id"],
            name="fk_voice_configs_org_version",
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
    stt_provider: Mapped[str] = mapped_column(String(40), nullable=False, default="elevenlabs")
    stt_model: Mapped[str] = mapped_column(String(60), nullable=False, default="scribe_v3")
    tts_provider: Mapped[str] = mapped_column(String(40), nullable=False, default="elevenlabs")
    tts_model: Mapped[str] = mapped_column(String(60), nullable=False, default="eleven_v3")
    voice_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    voice_display_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    speaking_speed: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    stability: Mapped[float] = mapped_column(Float, nullable=False, default=0.5)
    similarity_boost: Mapped[float] = mapped_column(Float, nullable=False, default=0.75)
    style: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    output_audio_format: Mapped[str] = mapped_column(
        String(40), nullable=False, default="mp3_44100_128"
    )
    interruption_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    voice_activity_detection_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )
