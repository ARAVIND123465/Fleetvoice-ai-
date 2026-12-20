"""Shared error and response envelope schemas."""

from typing import Any

from pydantic import BaseModel, Field


class ErrorBody(BaseModel):
    """Consistent error structure returned across all non-2xx API responses."""

    code: str = Field(..., examples=["VALIDATION_ERROR"])
    message: str = Field(..., examples=["Request validation failed"])
    request_id: str = Field(..., examples=["req-8f2a9c40"])
    details: list[dict[str, Any]] | None = None


class ErrorEnvelope(BaseModel):
    """Top-level API error wrapper."""

    error: ErrorBody
