"""Pydantic V2 request and response schemas for AI logistics chat endpoints."""

import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.language import MultilingualMetadata

SupportedLanguage = Literal["English", "Tamil", "Hindi", "Kannada"]

_LANGUAGE_INPUT_MAP: dict[str, str] = {
    "english": "English",
    "en-in": "English",
    "en": "English",
    "eng": "English",
    "tamil": "Tamil",
    "ta-in": "Tamil",
    "ta": "Tamil",
    "tam": "Tamil",
    "hindi": "Hindi",
    "hi-in": "Hindi",
    "hi": "Hindi",
    "hin": "Hindi",
    "kannada": "Kannada",
    "kn-in": "Kannada",
    "kn": "Kannada",
    "kan": "Kannada",
    "auto": "auto",
}

_SESSION_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,128}$")


class TokenUsage(BaseModel):
    """Optional token usage counters returned when supplied by Gemini."""

    prompt_tokens: int | None = None
    candidates_tokens: int | None = None
    total_tokens: int | None = None


class ChatRequest(BaseModel):
    """Validated public/demo chat request payload."""

    message: str = Field(..., min_length=1, max_length=2000)
    language: str = "English"
    language_mode: Literal["auto", "manual"] | None = None
    session_id: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("language")
    @classmethod
    def validate_supported_language(cls, value: str) -> str:
        """Accept English/Tamil/Hindi/Kannada names, BCP-47 tags, or 'auto'; reject others."""
        cleaned = value.strip().lower()
        normalized = _LANGUAGE_INPUT_MAP.get(cleaned)
        if normalized is None:
            raise ValueError(
                f"Unsupported language '{value}'. Supported: English, Tamil, Hindi, Kannada, auto."
            )
        return normalized

    @field_validator("message")
    @classmethod
    def validate_non_blank_message(cls, value: str) -> str:
        """Trim surrounding whitespace and forbid empty or null-byte input."""
        if "\x00" in value:
            raise ValueError("Message contains unsupported control bytes.")
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty or whitespace only.")
        return cleaned

    @field_validator("session_id")
    @classmethod
    def validate_session_id(cls, value: str | None) -> str | None:
        """Enforce safe URL-safe characters for client-supplied session IDs."""
        if value is None:
            return None
        cleaned = value.strip()
        if not _SESSION_ID_RE.match(cleaned):
            raise ValueError("Invalid session_id format.")
        return cleaned


class ChatResponse(BaseModel):
    """Structured AI response containing latency, model name, and optional token counts."""

    session_id: str
    response: str
    language: SupportedLanguage
    model: str
    latency_ms: int
    usage: TokenUsage | None = None
    multilingual: MultilingualMetadata | None = None
    disclaimer: str = (
        "Operational guidance only — no real fleet dispatch or database mutation was executed."
    )


class SessionResetResponse(BaseModel):
    """Confirmation returned after clearing an in-memory conversation session."""

    session_id: str
    cleared: bool
    message: str
