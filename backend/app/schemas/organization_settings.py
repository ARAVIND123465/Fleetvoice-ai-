"""Pydantic V2 request/response schemas for OrganizationSettings."""

import re
import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.tenancy import SUPPORTED_LANGUAGES

TIME_HHMM_PATTERN = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


class OrganizationSettingsUpdateRequest(BaseModel):
    """Update permitted per-organization preferences with strict language/duration validation."""

    model_config = ConfigDict(extra="forbid")

    preferred_languages: list[Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"]] | None = Field(
        default=None, min_length=1
    )
    default_voice_language: Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"] | None = None
    default_country_code: str | None = Field(default=None, min_length=2, max_length=2)
    date_format: str | None = Field(default=None, max_length=20)
    time_format: Literal["12h", "24h"] | None = None
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    business_hours: dict[str, Any] | None = None
    weekend_configuration: list[str] | None = None
    email_notifications_enabled: bool | None = None
    sms_notifications_enabled: bool | None = None
    whatsapp_notifications_enabled: bool | None = None
    ai_voice_enabled: bool | None = None
    call_recording_enabled: bool | None = None
    human_approval_required: bool | None = None
    maximum_call_duration_seconds: int | None = Field(default=None, ge=30, le=3600)

    @field_validator("preferred_languages")
    @classmethod
    def dedupe_languages(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        deduped = list(dict.fromkeys(v))
        for code in deduped:
            if code not in SUPPORTED_LANGUAGES:
                raise ValueError(f"Unsupported language '{code}'.")
        return deduped

    @field_validator("business_hours")
    @classmethod
    def validate_business_hours(cls, v: dict[str, Any] | None) -> dict[str, Any] | None:
        if v is None:
            return None
        start = v.get("start")
        end = v.get("end")
        if not (isinstance(start, str) and TIME_HHMM_PATTERN.match(start)):
            raise ValueError("business_hours.start must be in HH:MM (24h) format.")
        if not (isinstance(end, str) and TIME_HHMM_PATTERN.match(end)):
            raise ValueError("business_hours.end must be in HH:MM (24h) format.")
        if start >= end:
            raise ValueError("business_hours.start must be earlier than business_hours.end.")
        return {"start": start, "end": end}

    @model_validator(mode="after")
    def validate_default_in_preferred(self) -> "OrganizationSettingsUpdateRequest":
        if (
            self.preferred_languages is not None
            and self.default_voice_language is not None
            and self.default_voice_language not in self.preferred_languages
        ):
            raise ValueError("default_voice_language must be included in preferred_languages.")
        return self


class OrganizationSettingsResponse(BaseModel):
    """Typed organization settings response."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    preferred_languages: list[str]
    default_voice_language: str
    default_country_code: str
    date_format: str
    time_format: str
    currency: str
    business_hours: dict[str, Any]
    weekend_configuration: list[str]
    email_notifications_enabled: bool
    sms_notifications_enabled: bool
    whatsapp_notifications_enabled: bool
    ai_voice_enabled: bool
    call_recording_enabled: bool
    human_approval_required: bool
    maximum_call_duration_seconds: int
    created_at: datetime
    updated_at: datetime
