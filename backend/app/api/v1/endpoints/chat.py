"""AI logistics chat and temporary session management endpoints."""

from fastapi import APIRouter, Depends, Request, status

from app.ai.llm.service import LogisticsChatService, get_chat_service
from app.core.exceptions import AppAPIError
from app.schemas.chat import ChatRequest, ChatResponse, SessionResetResponse
from app.schemas.common import ErrorEnvelope

router = APIRouter(prefix="/ai", tags=["AI Chat"])

_MAX_REQUEST_BYTES = 32 * 1024


async def _enforce_request_size(request: Request) -> None:
    """Reject oversized JSON payloads cleanly before Pydantic parsing or LLM calls."""
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            if int(content_length) > _MAX_REQUEST_BYTES:
                raise AppAPIError(
                    status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                    code="PAYLOAD_TOO_LARGE",
                    message="Request body exceeds maximum allowed 32 KB limit.",
                )
        except ValueError:
            pass
    body = await request.body()
    if len(body) > _MAX_REQUEST_BYTES:
        raise AppAPIError(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            code="PAYLOAD_TOO_LARGE",
            message="Request body exceeds maximum allowed 32 KB limit.",
        )


@router.post(
    "/chat",
    response_model=ChatResponse,
    dependencies=[Depends(_enforce_request_size)],
    summary="Multilingual logistics AI assistant chat",
    responses={
        413: {"model": ErrorEnvelope, "description": "Payload exceeds 32 KB limit"},
        422: {"model": ErrorEnvelope, "description": "Invalid input or unsupported language"},
        429: {"model": ErrorEnvelope, "description": "Development rate limit exceeded"},
        502: {"model": ErrorEnvelope, "description": "Upstream LLM provider error"},
        503: {"model": ErrorEnvelope, "description": "LLM API key or model not configured"},
        504: {"model": ErrorEnvelope, "description": "LLM provider request timed out"},
    },
)
def post_ai_chat(
    request: Request,
    payload: ChatRequest,
    chat_service: LogisticsChatService = Depends(get_chat_service),  # noqa: B008
) -> ChatResponse:
    """Process one user turn with FleetVoice AI using bounded in-memory session history."""
    client_host = request.client.host if request.client else "unknown"
    return chat_service.chat(payload, client_key=client_host)


@router.delete(
    "/sessions/{session_id}",
    response_model=SessionResetResponse,
    summary="Reset temporary conversation session memory",
)
def delete_ai_session(
    session_id: str,
    chat_service: LogisticsChatService = Depends(get_chat_service),  # noqa: B008
) -> SessionResetResponse:
    """Clear bounded in-memory history for a specific session without exposing transcripts."""
    return chat_service.reset_session(session_id)
