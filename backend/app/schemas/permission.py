"""Pydantic V2 schemas for Permission catalog & effective permissions."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    name: str
    description: str | None = None
    module: str
    action: str
    created_at: datetime


class EffectivePermissionsResponse(BaseModel):
    organization_id: uuid.UUID
    user_id: uuid.UUID
    membership_id: uuid.UUID
    role_slugs: list[str]
    permissions: list[str]
