"""Pydantic V2 request/response schemas for Organization management."""

import re
import uuid
from datetime import datetime
from typing import Literal
from zoneinfo import available_timezones

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.core.tenancy import SUPPORTED_LANGUAGES
from app.models.organization import OnboardingStatus, OrganizationStatus

SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
COUNTRY_PATTERN = re.compile(r"^[A-Z]{2}$")
PHONE_PATTERN = re.compile(r"^\+?[0-9\-\s()]{7,20}$")
_VALID_TIMEZONES = available_timezones()


def normalize_slug(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return cleaned


class OrganizationCreateRequest(BaseModel):
    """Strict provisioning request rejecting unexpected privileged fields."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=120)
    legal_name: str | None = Field(default=None, max_length=240)
    business_type: str | None = Field(default=None, max_length=80)
    business_email: EmailStr | None = None
    business_phone: str | None = Field(default=None, max_length=32)
    website: str | None = Field(default=None, max_length=255)
    logo_url: str | None = Field(default=None, max_length=500)
    address_line_1: str | None = Field(default=None, max_length=200)
    address_line_2: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country_code: str = Field(default="IN", min_length=2, max_length=2)
    postal_code: str | None = Field(default=None, max_length=20)
    timezone: str = Field(default="Asia/Kolkata", min_length=2, max_length=64)
    default_language: Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"] = "en-IN"

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Organization name must contain at least 2 non-space characters.")
        return cleaned

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip().lower()
        if not SLUG_PATTERN.match(cleaned):
            raise ValueError("Slug must contain lowercase letters, digits, and single hyphens.")
        return cleaned

    @field_validator("business_phone")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not PHONE_PATTERN.match(cleaned):
            raise ValueError("Invalid business phone number format.")
        return cleaned

    @field_validator("website", "logo_url")
    @classmethod
    def validate_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("URL must start with http:// or https://.")
        return cleaned

    @field_validator("country_code")
    @classmethod
    def validate_country(cls, v: str) -> str:
        upper = v.strip().upper()
        if not COUNTRY_PATTERN.match(upper):
            raise ValueError("Country code must be a 2-letter ISO-3166 uppercase code.")
        return upper

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned not in _VALID_TIMEZONES:
            raise ValueError(f"Unsupported IANA timezone '{cleaned}'.")
        return cleaned

    @field_validator("default_language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        if v not in SUPPORTED_LANGUAGES:
            raise ValueError(f"Unsupported language '{v}'.")
        return v


class OrganizationUpdateRequest(BaseModel):
    """Profile update schema; forbids modifying id, slug, ownership, or privileged status."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=200)
    legal_name: str | None = Field(default=None, max_length=240)
    business_type: str | None = Field(default=None, max_length=80)
    business_email: EmailStr | None = None
    business_phone: str | None = Field(default=None, max_length=32)
    website: str | None = Field(default=None, max_length=255)
    logo_url: str | None = Field(default=None, max_length=500)
    address_line_1: str | None = Field(default=None, max_length=200)
    address_line_2: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country_code: str | None = Field(default=None, min_length=2, max_length=2)
    postal_code: str | None = Field(default=None, max_length=20)
    timezone: str | None = Field(default=None, min_length=2, max_length=64)
    default_language: Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"] | None = None
    onboarding_status: OnboardingStatus | None = None

    @field_validator("business_phone")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not PHONE_PATTERN.match(cleaned):
            raise ValueError("Invalid business phone number format.")
        return cleaned

    @field_validator("website", "logo_url")
    @classmethod
    def validate_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("URL must start with http:// or https://.")
        return cleaned

    @field_validator("country_code")
    @classmethod
    def validate_country(cls, v: str | None) -> str | None:
        if v is None:
            return None
        upper = v.strip().upper()
        if not COUNTRY_PATTERN.match(upper):
            raise ValueError("Country code must be a 2-letter ISO-3166 uppercase code.")
        return upper

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if cleaned not in _VALID_TIMEZONES:
            raise ValueError(f"Unsupported IANA timezone '{cleaned}'.")
        return cleaned


class OrganizationStatusUpdateRequest(BaseModel):
    """Privileged status transition request."""

    model_config = ConfigDict(extra="forbid")

    status: OrganizationStatus
    reason: str | None = Field(default=None, max_length=300)


class OrganizationResponse(BaseModel):
    """Serialized organization profile returned from authorized API routes."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    legal_name: str | None = None
    business_type: str | None = None
    business_email: str | None = None
    business_phone: str | None = None
    website: str | None = None
    logo_url: str | None = None
    address_line_1: str | None = None
    address_line_2: str | None = None
    city: str | None = None
    state: str | None = None
    country_code: str
    postal_code: str | None = None
    timezone: str
    default_language: str
    status: OrganizationStatus
    onboarding_status: OnboardingStatus
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None = None


class OrganizationListResponse(BaseModel):
    """Paginated organization list response."""

    items: list[OrganizationResponse]
    total: int
    limit: int
    offset: int
