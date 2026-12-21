"""Pydantic V2 request and response schemas for Public Let's Talk Voice AI Demo."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.language import MultilingualMetadata
from app.schemas.speech import VoicePipelineLatencies

DemoConnectionState = Literal[
    "idle",
    "requesting_permission",
    "connecting",
    "listening",
    "user_speaking",
    "processing",
    "assistant_speaking",
    "interrupted",
    "reconnecting",
    "error",
    "expired",
    "ended",
]


class DemoStatusResponse(BaseModel):
    """Public capability summary without revealing secrets or internal accounts."""

    enabled: bool
    status: Literal["disabled", "not_configured", "ready_unverified"]
    llm_configured: bool
    stt_configured: bool
    tts_configured: bool
    realtime_available: bool
    turn_based_available: bool
    text_fallback_available: bool
    stt_model: str
    realtime_stt_model: str
    tts_model: str
    audio_format: str
    max_session_seconds: int
    max_turns: int
    max_turn_seconds: int
    idle_timeout_seconds: int
    active_sessions: int
    max_concurrent_sessions: int
    daily_sessions_used: int
    daily_session_limit: int
    supported_languages: list[str]


class CreateDemoSessionRequest(BaseModel):
    """Optional configuration requested by public landing page visitor."""

    language: str = Field(default="en-IN", max_length=32)
    voice_profile: str = Field(default="logistics_assistant", max_length=64)
    scenario: str | None = Field(default=None, max_length=64)


class CreateDemoSessionResponse(BaseModel):
    """Scoped, short-lived public demo session credentials and capability snapshot."""

    session_id: str
    demo_token: str
    token_expires_in_seconds: int
    created_at_epoch: int
    expires_at_epoch: int
    max_session_seconds: int
    max_turns: int
    max_turn_seconds: int
    idle_timeout_seconds: int
    language_preference: str
    language_mode: Literal["auto", "manual"]
    voice_profile: str
    realtime_available: bool
    turn_based_available: bool
    text_fallback_available: bool
    websocket_path: str
    disclaimer: str = (
        "Public FleetVoice AI interactive demonstration only. Simulated workflows do not "
        "dispatch vehicles, contact drivers, or modify fleet data. Only use when safely parked."
    )


class DemoSessionDetailsResponse(BaseModel):
    """Sanitized public demo session status, counters & expiration snapshot."""

    session_id: str
    created_at_epoch: int
    expires_at_epoch: int
    remaining_seconds: int
    language_preference: str
    language_mode: Literal["auto", "manual"]
    voice_profile: str
    turn_count: int
    max_turns: int
    audio_seconds_used: float
    llm_prompt_tokens: int
    llm_candidates_tokens: int
    tts_characters_used: int
    connection_state: str
    transport_mode: Literal["realtime", "turn_based", "text"]
    expired: bool


class UpdateDemoLanguageRequest(BaseModel):
    """Language update payload scoped to an active demo session."""

    preferred_language: str = Field(..., min_length=2, max_length=32)
    mode: Literal["auto", "manual"] | None = None
    voice_profile: str | None = Field(default=None, max_length=64)


class DemoTextTurnRequest(BaseModel):
    """Fallback text turn payload strictly bounded to public demo session rules."""

    message: str = Field(..., min_length=1, max_length=1000)
    language: str | None = Field(default=None, max_length=32)
    language_mode: Literal["auto", "manual"] | None = None


class DemoTextTurnResponse(BaseModel):
    """Validated public demo text-turn response."""

    session_id: str
    response: str
    language: str
    model: str
    latency_ms: int
    turn_count: int
    max_turns: int
    remaining_seconds: int
    multilingual: MultilingualMetadata | None = None
    disclaimer: str = (
        "Public demonstration guidance only — no dispatch or live shipment update was executed."
    )


class DemoVoiceTurnResponse(BaseModel):
    """Validated turn-based demo audio turn response with safe text fallback."""

    session_id: str
    transcript: str
    response: str
    language: str
    audio_available: bool
    audio_base64: str | None = None
    audio_mime_type: str | None = None
    tts_error_code: str | None = None
    turn_count: int
    max_turns: int
    remaining_seconds: int
    latency_ms: int
    latencies: VoicePipelineLatencies
    request_id: str
    multilingual: MultilingualMetadata | None = None
    disclaimer: str = (
        "Public demonstration guidance only — audio is temporary in memory and never stored."
    )


class DeleteDemoSessionResponse(BaseModel):
    """Confirmation of public demo session termination and memory cleanup."""

    session_id: str
    closed: bool
    message: str
