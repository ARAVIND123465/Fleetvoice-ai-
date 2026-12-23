"""Typed response schemas for root, health, readiness, LLM config, and DB probes."""

from typing import Literal

from pydantic import BaseModel

DependencyState = Literal["not_configured", "healthy", "unhealthy"]


class RootStatusResponse(BaseModel):
    """Root service identification response schema."""

    service: str
    version: str
    status: Literal["running"]


class LLMProviderHealth(BaseModel):
    """Distinguishes static LLM configuration from live verified provider connectivity."""

    provider: Literal["gemini"]
    model: str
    configured: bool
    connectivity_verified: bool
    status: Literal["configured_unverified", "not_configured"]


class STTProviderHealth(BaseModel):
    """Distinguishes static STT configuration from live verified ElevenLabs connectivity."""

    provider: Literal["elevenlabs"]
    model: str
    configured: bool
    connectivity_verified: bool
    status: Literal["configured_unverified", "not_configured"]
    supported_formats: list[str]
    max_duration_seconds: int


class TTSProviderHealth(BaseModel):
    """Distinguishes static TTS config and voice setup from live verified connectivity."""

    provider: Literal["elevenlabs"]
    model: str
    output_format: str
    configured: bool
    voice_configured: bool
    connectivity_verified: bool
    status: Literal["configured_unverified", "voice_not_configured", "not_configured"]


class RealtimeVoiceHealth(BaseModel):
    """Reports opt-in flag and static readiness for real-time WebSocket voice streaming."""

    enabled: bool
    stt_model: str
    tts_model: str
    audio_format: str
    connectivity_verified: bool
    status: Literal["disabled", "not_configured", "configured_unverified"]


class HealthStatusResponse(BaseModel):
    """Basic application health check response schema."""

    status: Literal["healthy"]
    service: str
    version: str
    environment: str
    llm_provider: LLMProviderHealth
    stt_provider: STTProviderHealth
    tts_provider: TTSProviderHealth
    realtime_voice: RealtimeVoiceHealth


class LivenessResponse(BaseModel):
    """Container/orchestrator process liveness probe schema."""

    status: Literal["alive"]
    service: str
    version: str


class ReadinessDependencies(BaseModel):
    """Infrastructure dependency status breakdown."""

    postgresql: DependencyState
    redis: DependencyState
    celery: DependencyState


class ReadinessResponse(BaseModel):
    """Readiness probe truthfully reporting live PostgreSQL and unconfigured services."""

    status: Literal["not_ready", "ready"]
    ready: bool
    service: str
    version: str
    environment: str
    message: str
    dependencies: ReadinessDependencies


class DatabaseHealthResponse(BaseModel):
    """Dedicated SQLAlchemy + Psycopg 3 database connectivity probe schema."""

    status: Literal["healthy", "unhealthy"]
    database: Literal["postgresql"]
    architecture: Literal["sync_sqlalchemy_psycopg3"]
    connected: bool
    pool_pre_ping: bool
    detail: str


class AsyncDatabaseHealthResponse(BaseModel):
    """Typed Phase 3 async PostgreSQL health response (never exposes secrets)."""

    status: Literal["healthy", "disabled", "unavailable"]
    database: Literal["postgresql"]
    connected: bool
    latency_ms: float | None = None
    timestamp: str
