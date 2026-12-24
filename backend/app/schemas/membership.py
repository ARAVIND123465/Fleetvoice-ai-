"""Pydantic V2 schemas for OrganizationMembership & role assignments."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.organization_membership import MembershipStatus


class MembershipUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    employee_reference: str | None = Field(default=None, max_length=64)
    department: str | None = Field(default=None, max_length=100)
    job_title: str | None = Field(default=None, max_length=100)
    membership_status: MembershipStatus | None = None


class AssignRoleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role_id: uuid.UUID


class MembershipResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    user_id: uuid.UUID
    employee_reference: str | None = None
    department: str | None = None
    job_title: str | None = None
    membership_status: MembershipStatus
    joined_at: datetime | None = None
    suspended_at: datetime | None = None
    removed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    role_ids: list[uuid.UUID] = Field(default_factory=list)


class MembershipListResponse(BaseModel):
    items: list[MembershipResponse]
    total: int
    limit: int
    offset: int
