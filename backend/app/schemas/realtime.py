"""Pydantic V2 request, token, and status schemas for real-time voice WebSocket endpoints."""

from typing import Literal

from pydantic import BaseModel, Field

RealtimeState = Literal[
    "idle",
    "connecting",
    "listening",
    "user_speaking",
    "processing",
    "assistant_speaking",
    "interrupted",
    "reconnecting",
    "error",
    "ended",
]


class RealtimeTokenRequest(BaseModel):
    """Optional initial parameters requested when minting a short-lived realtime session token."""

    language: str = Field(default="en-IN", max_length=32)
    voice_profile: str = Field(default="logistics_assistant", max_length=64)
    session_id: str | None = Field(default=None, min_length=8, max_length=128)


class RealtimeTokenResponse(BaseModel):
    """Short-lived HMAC session token allowing authorized WebSocket connection setup."""

    token: str
    realtime_session_id: str
    websocket_path: str
    expires_in_seconds: int
    stt_model: str
    tts_model: str
    audio_format: str
    tts_output_format: str
    commit_strategy: Literal["vad", "manual"]
    vad_silence_threshold_seconds: float
    max_session_seconds: int
    max_turns: int


class RealtimeStatusResponse(BaseModel):
    """Truthful real-time capability and capacity status without leaking secrets."""

    enabled: bool
    status: Literal["disabled", "not_configured", "ready_unverified"]
    stt_model: str
    tts_model: str
    audio_format: str
    tts_output_format: str
    active_sessions: int
    max_concurrent_sessions: int
    daily_audio_seconds_used: int
    daily_audio_seconds_budget: int
    daily_characters_used: int
    daily_character_budget: int
