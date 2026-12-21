"""Protected session memory inspection, statistics, and reset endpoints."""

from fastapi import APIRouter, Depends, Header

from app.ai.memory.manager import UnifiedConversationMemoryManager, get_memory_manager
from app.core.exceptions import MemoryUnauthorizedError
from app.schemas.common import ErrorEnvelope
from app.schemas.memory import (
    MemoryInspectionResponse,
    MemoryResetResponse,
    MemoryStatsResponse,
)

router = APIRouter(prefix="/ai/sessions", tags=["AI Conversation Memory"])


@router.get(
    "/{session_id}/memory",
    response_model=MemoryInspectionResponse,
    summary="Inspect sanitized conversation memory, entities, and workflow state",
    responses={
        403: {"model": ErrorEnvelope, "description": "Disabled, cross-session, or demo blocked"},
        404: {"model": ErrorEnvelope, "description": "Session memory not found or expired"},
    },
)
async def get_session_memory(
    session_id: str,
    x_session_id: str | None = Header(default=None, alias="X-Session-ID"),
    memory_manager: UnifiedConversationMemoryManager = Depends(get_memory_manager),  # noqa: B008
) -> MemoryInspectionResponse:
    """Return authorized, sanitized memory excluding prompts, secrets & raw checkpoints."""
    if not x_session_id or x_session_id != session_id:
        raise MemoryUnauthorizedError(
            "Provide matching X-Session-ID header proving session ownership."
        )
    return memory_manager.inspect_session(
        session_id=session_id,
        presented_session_id=x_session_id,
    )


@router.get(
    "/{session_id}/memory/stats",
    response_model=MemoryStatsResponse,
    summary="Inspect token budget estimates, summarization metrics, and memory stats",
    responses={
        403: {"model": ErrorEnvelope, "description": "Disabled, cross-session, or demo blocked"},
        404: {"model": ErrorEnvelope, "description": "Session memory not found or expired"},
    },
)
async def get_session_memory_stats(
    session_id: str,
    x_session_id: str | None = Header(default=None, alias="X-Session-ID"),
    memory_manager: UnifiedConversationMemoryManager = Depends(get_memory_manager),  # noqa: B008
) -> MemoryStatsResponse:
    """Return compact context token telemetry and workflow counts for one authorized session."""
    if not x_session_id or x_session_id != session_id:
        raise MemoryUnauthorizedError(
            "Provide matching X-Session-ID header proving session ownership."
        )
    return memory_manager.get_stats(
        session_id=session_id,
        presented_session_id=x_session_id,
    )


@router.delete(
    "/{session_id}/memory",
    response_model=MemoryResetResponse,
    summary="Explicitly reset temporary session memory, entities, summary & checkpoints",
    responses={
        403: {"model": ErrorEnvelope, "description": "Disabled, cross-session, or demo blocked"},
    },
)
async def delete_session_memory(
    session_id: str,
    x_session_id: str | None = Header(default=None, alias="X-Session-ID"),
    memory_manager: UnifiedConversationMemoryManager = Depends(get_memory_manager),  # noqa: B008
) -> MemoryResetResponse:
    """Clear conversation history, extracted entities, summary, and LangGraph checkpoints."""
    if x_session_id and x_session_id != session_id:
        raise MemoryUnauthorizedError()
    return memory_manager.reset_session_memory(
        session_id=session_id,
        presented_session_id=x_session_id or session_id,
    )
