"""Exported agent API router cleanly mounted under /api/v1/ai/agents."""

from app.api.v1.endpoints.agents import router

__all__ = ["router"]
