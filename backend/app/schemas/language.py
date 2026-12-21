"""Pydantic V2 request and response schemas for multilingual language APIs and metadata."""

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
LanguageAvailabilityStatus = Literal[
    "available",
    "ready_unverified",
    "text_only",
    "not_configured",
    "disabled",
]


class LanguageProviderCodesSchema(BaseModel):
    """Explicit separation between FleetVoice locale tags and vendor language codes."""

    application_code: str
    stt_code: str
    realtime_stt_code: str
    tts_code: str


class LanguageCapabilitySchema(BaseModel):
    """Verified per-language capability descriptor for frontend & diagnostics."""

    code: str
    display_name: str
    native_name: str
    llm_name: str
    provider_codes: LanguageProviderCodesSchema
    supported_stt_models: list[str]
    supported_tts_models: list[str]
    voice_profiles: list[str]
    availability_status: LanguageAvailabilityStatus
    fallback_behavior: str
    unicode_script: str


class LanguagesListResponse(BaseModel):
    """Response for GET /api/v1/ai/languages describing verified language capabilities."""

    default_language: str
    auto_language_detection: bool
    code_switching_enabled: bool
    language_switch_confirmation: bool
    realtime_multilingual_mode: bool
    stt_model: str
    realtime_stt_model: str
    tts_model: str
    multilingual_tts_model: str
    languages: list[LanguageCapabilitySchema]


class UpdateSessionLanguageRequest(BaseModel):
    """Authorized request payload to update active session language preference."""

    preferred_language: str = Field(..., min_length=2, max_length=32)
    mode: LanguageMode | None = None
    voice_profile: str | None = Field(default=None, max_length=64)


class UpdateSessionLanguageResponse(BaseModel):
    """Confirmed active session language preference and voice routing availability."""

    session_id: str
    preferred_language: str
    language_mode: LanguageMode
    supported: bool
    voice_available: bool
    tts_model: str
    streaming_supported: bool
    limitation_note: str | None = None


class MultilingualMetadata(BaseModel):
    """Validated language detection, switching, and identifier metadata per turn."""

    detected_language: str | None = None
    preferred_language: str
    response_language: str
    language_source: LanguageSource
    language_mode: LanguageMode
    language_switch_requested: bool = False
    language_confirmation_required: bool = False
    mixed_language_detected: bool = False
    detected_language_probability: float | None = Field(
        default=None,
        description="Vendor-reported language detection probability (0.0-1.0), never invented.",
    )
    preserved_identifiers: list[str] = Field(default_factory=list)
    unsupported_language_requested: str | None = None
    voice_route_model: str | None = None
    voice_limitation_note: str | None = None
    memory_limitation_note: str = (
        "Conversation and language context are held temporarily in local process memory "
        "and reset on server restart."
    )
