"""Pydantic V2 schemas for global User profiles."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import UserStatus


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    display_name: str | None = Field(default=None, max_length=160)
    email: EmailStr
    phone_number: str | None = Field(default=None, max_length=32)
    preferred_language: Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"] = "en-IN"
    timezone: str = Field(default="Asia/Kolkata", max_length=64)


class UserProfileUpdateRequest(BaseModel):
    """Permitted personal profile fields only (never status, email, or roles)."""

    model_config = ConfigDict(extra="forbid")

    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    display_name: str | None = Field(default=None, max_length=160)
    phone_number: str | None = Field(default=None, max_length=32)
    profile_image_url: str | None = Field(default=None, max_length=500)
    preferred_language: Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"] | None = None
    timezone: str | None = Field(default=None, max_length=64)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    first_name: str
    last_name: str | None = None
    display_name: str
    email: str
    normalized_email: str
    phone_number: str | None = None
    profile_image_url: str | None = None
    preferred_language: str
    timezone: str
    status: UserStatus
    email_verified_at: datetime | None = None
    phone_verified_at: datetime | None = None
    last_login_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
