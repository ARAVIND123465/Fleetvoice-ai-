"""Domain types and validated contracts for FleetVoice AI multilingual intelligence."""

from dataclasses import dataclass, field
from typing import Literal

from pydantic import BaseModel, Field

LanguageMode = Literal["auto", "manual"]
LanguageSource = Literal[
    "manual_selection",
    "explicit_command",
    "session_preference",
    "stt_detected",
    "text_script_hint",
    "default_fallback",
]
DetectionConfidence = Literal["high", "medium", "low", "uncertain"]
LanguageAvailabilityStatus = Literal[
    "available",
    "ready_unverified",
    "text_only",
    "not_configured",
    "disabled",
]


@dataclass(frozen=True)
class LanguageDefinition:
    """Canonical specification distinguishing application locale from vendor codes."""

    app_code: str
    display_name: str
    native_name: str
    llm_name: str
    stt_code: str
    realtime_stt_code: str
    tts_code: str
    supported_stt_models: tuple[str, ...]
    supported_tts_models: tuple[str, ...]
    voice_profiles: tuple[str, ...]
    availability_status: LanguageAvailabilityStatus
    fallback_behavior: str
    unicode_script: str


@dataclass(frozen=True)
class LanguageDetectionResult:
    """Deterministic language decision computed strictly from verified signal inputs."""

    detected_language: str | None
    raw_provider_code: str | None
    provider_probability: float | None
    confidence: DetectionConfidence
    mixed_language_detected: bool
    secondary_languages: tuple[str, ...] = ()
    switch_requested_language: str | None = None
    unsupported_requested_language: str | None = None
    requires_confirmation: bool = False
    source: LanguageSource = "default_fallback"


@dataclass
class LanguageChangeRecord:
    """Bounded audit entry recording an explicit or automatic session language change."""

    previous_language: str
    new_language: str
    source: LanguageSource
    reason: str


@dataclass
class LanguageContextState:
    """Session-scoped conversation language memory (in-memory only, lost on restart)."""

    session_id: str
    initial_language: str
    current_detected_language: str | None
    preferred_response_language: str
    selection_mode: LanguageMode
    last_confirmed_language: str
    recent_language_changes: list[LanguageChangeRecord] = field(default_factory=list)
    detected_language_source: LanguageSource | None = None


@dataclass(frozen=True)
class VoiceRouteDecision:
    """Language-compatible TTS route separating batch, streaming, and text-only paths."""

    language_bcp47: str
    model_id: str
    voice_profile_id: str
    provider_voice_id: str
    tts_language_code: str | None
    output_format: str
    streaming_supported: bool
    batch_fallback_recommended: bool
    voice_available: bool
    limitation_note: str | None = None


class StructuredMultilingualDecision(BaseModel):
    """Validated metadata separating spoken response text from application routing metadata."""

    detected_language: str | None = Field(default=None, max_length=16)
    preferred_language: str = Field(..., min_length=2, max_length=16)
    response_language: str = Field(..., min_length=2, max_length=16)
    language_source: LanguageSource
    language_switch_requested: bool = False
    mixed_language_detected: bool = False
    response_text: str = Field(..., min_length=1)
