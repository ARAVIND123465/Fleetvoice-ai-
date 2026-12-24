"""Pydantic V2 schemas for OrganizationInvitations (never exposes raw tokens)."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.organization_invitation import InvitationStatus


class InvitationCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invited_email: EmailStr
    role_id: uuid.UUID | None = None
    expires_in_hours: int = Field(default=72, ge=1, le=720)


class InvitationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    invited_email: str
    role_id: uuid.UUID | None = None
    invited_by: uuid.UUID | None = None
    invitation_status: InvitationStatus
    expires_at: datetime
    accepted_at: datetime | None = None
    revoked_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
