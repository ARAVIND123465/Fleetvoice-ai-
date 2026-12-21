"""Public Let's Talk Voice AI Demo endpoints isolated from internal workspace APIs."""

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    Header,
    Query,
    Request,
    UploadFile,
    WebSocket,
)

from app.ai.demo.service import PublicVoiceDemoService, get_public_demo_service
from app.core.config import Settings, get_settings
from app.core.exceptions import AudioTooLargeError, DemoUnauthorizedError
from app.core.logging import request_id_ctx
from app.schemas.common import ErrorEnvelope
from app.schemas.demo import (
    CreateDemoSessionRequest,
    CreateDemoSessionResponse,
    DeleteDemoSessionResponse,
    DemoSessionDetailsResponse,
    DemoStatusResponse,
    DemoTextTurnRequest,
    DemoTextTurnResponse,
    DemoVoiceTurnResponse,
    UpdateDemoLanguageRequest,
)
from app.schemas.language import UpdateSessionLanguageResponse

router = APIRouter(prefix="/demo", tags=["Public Voice Demo"])

_CHUNK_SIZE = 64 * 1024


def _resolve_request_id(request: Request) -> str:
    req_id = getattr(request.state, "request_id", None)
    if isinstance(req_id, str) and req_id:
        return req_id
    return request_id_ctx.get()


def _resolve_settings(request: Request) -> Settings:
    app_settings = getattr(request.app.state, "settings", None)
    return app_settings if isinstance(app_settings, Settings) else get_settings()


def _extract_demo_token(
    authorization: str | None = Header(default=None),  # noqa: B008
    x_demo_token: str | None = Header(default=None, alias="X-Demo-Token"),  # noqa: B008
) -> str:
    if x_demo_token and x_demo_token.strip():
        return x_demo_token.strip()
    if authorization and authorization.strip().lower().startswith("bearer "):
        tok = authorization.strip()[7:].strip()
        if tok:
            return tok
    raise DemoUnauthorizedError("Missing public demo session token.")


async def _read_upload_bounded(upload: UploadFile, max_size_mb: int) -> bytes:
    max_bytes = max_size_mb * 1024 * 1024
    chunks: list[bytes] = []
    total = 0
    try:
        while True:
            chunk = await upload.read(_CHUNK_SIZE)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                raise AudioTooLargeError(max_size_mb)
            chunks.append(chunk)
        return b"".join(chunks)
    finally:
        await upload.close()


@router.get(
    "/status",
    response_model=DemoStatusResponse,
    summary="Inspect public Let's Talk Voice AI demo enablement & capacity",
)
async def get_demo_status(
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> DemoStatusResponse:
    """Return non-sensitive public demo readiness and conservative limits."""
    return demo_service.get_status()


@router.post(
    "/sessions",
    response_model=CreateDemoSessionResponse,
    summary="Create a short-lived, origin-scoped public Let's Talk demo session",
    responses={
        403: {"model": ErrorEnvelope, "description": "Public demo disabled or origin forbidden"},
        429: {"model": ErrorEnvelope, "description": "IP rate, concurrent, or daily limit reached"},
        503: {"model": ErrorEnvelope, "description": "Gemini AI credentials unconfigured"},
    },
)
async def create_demo_session(
    request: Request,
    payload: CreateDemoSessionRequest | None = None,
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> CreateDemoSessionResponse:
    """Create an isolated temporary visitor demo session without registration."""
    client_host = request.client.host if request.client else "unknown"
    origin = request.headers.get("origin")
    return demo_service.create_session(
        payload=payload or CreateDemoSessionRequest(),
        origin=origin,
        client_host=client_host,
    )


@router.get(
    "/sessions/{session_id}",
    response_model=DemoSessionDetailsResponse,
    summary="Get active public demo session status and usage snapshot",
    responses={
        401: {"model": ErrorEnvelope, "description": "Invalid or missing demo session token"},
        403: {"model": ErrorEnvelope, "description": "Public demo disabled"},
        410: {"model": ErrorEnvelope, "description": "Session expired"},
    },
)
async def get_demo_session(
    session_id: str,
    request: Request,
    token: str = Depends(_extract_demo_token),
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> DemoSessionDetailsResponse:
    """Verify demo token ownership and return session remaining seconds & turn/usage stats."""
    return demo_service.get_session_details(
        session_id=session_id,
        token=token,
        origin=request.headers.get("origin"),
    )


@router.delete(
    "/sessions/{session_id}",
    response_model=DeleteDemoSessionResponse,
    summary="End public demo session and clear temporary conversation memory",
)
async def delete_demo_session(
    session_id: str,
    request: Request,
    token: str = Depends(_extract_demo_token),
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> DeleteDemoSessionResponse:
    """Revoke session token, free concurrency slot & purge in-memory turns."""
    return demo_service.delete_session(
        session_id=session_id,
        token=token,
        origin=request.headers.get("origin"),
    )


@router.patch(
    "/sessions/{session_id}/language",
    response_model=UpdateSessionLanguageResponse,
    summary="Update language preference cleanly inside an active public demo session",
)
async def update_demo_session_language(
    session_id: str,
    payload: UpdateDemoLanguageRequest,
    request: Request,
    token: str = Depends(_extract_demo_token),
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> UpdateSessionLanguageResponse:
    """Switch active public demo language between turns while preserving conversation context."""
    return demo_service.update_language(
        session_id=session_id,
        token=token,
        origin=request.headers.get("origin"),
        payload=payload,
    )


@router.post(
    "/sessions/{session_id}/text-turn",
    response_model=DemoTextTurnResponse,
    summary="Send text fallback message inside an authorized public demo session",
)
async def post_demo_text_turn(
    session_id: str,
    payload: DemoTextTurnRequest,
    request: Request,
    token: str = Depends(_extract_demo_token),
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> DemoTextTurnResponse:
    """Execute one Gemini text turn bound to public demo prompt and turn limits."""
    client_host = request.client.host if request.client else "unknown"
    return await demo_service.handle_text_turn(
        session_id=session_id,
        token=token,
        origin=request.headers.get("origin"),
        payload=payload,
        client_key=client_host,
    )


@router.post(
    "/sessions/{session_id}/voice-turn",
    response_model=DemoVoiceTurnResponse,
    summary="Turn-based Audio -> STT -> Gemini -> TTS fallback inside public demo session",
)
async def post_demo_voice_turn(
    session_id: str,
    request: Request,
    audio: UploadFile = File(...),  # noqa: B008
    language: str | None = Form(default=None),  # noqa: B008
    token: str = Depends(_extract_demo_token),
    demo_service: PublicVoiceDemoService = Depends(get_public_demo_service),  # noqa: B008
) -> DemoVoiceTurnResponse:
    """Execute turn-based demo audio turn when WebSocket realtime mode is unavailable."""
    settings = _resolve_settings(request)
    raw_bytes = await _read_upload_bounded(audio, settings.STT_MAX_AUDIO_SIZE_MB)
    client_host = request.client.host if request.client else "unknown"
    return await demo_service.handle_voice_turn(
        session_id=session_id,
        token=token,
        origin=request.headers.get("origin"),
        raw_bytes=raw_bytes,
        filename=audio.filename,
        content_type=audio.content_type,
        language=language,
        request_id=_resolve_request_id(request),
        client_key=client_host,
    )


@router.websocket("/voice")
async def websocket_public_demo_voice(
    websocket: WebSocket,
    session_id: str = Query(default=""),
    token: str = Query(default=""),
) -> None:
    """Bidirectional public demo WebSocket reusing RealtimeSession with strict demo isolation."""
    demo_service = getattr(websocket.app.state, "demo_service", None)
    if not isinstance(demo_service, PublicVoiceDemoService):
        await websocket.close(code=4403, reason="Public demo service unavailable")
        return

    await demo_service.handle_websocket(
        websocket=websocket,
        session_id=session_id,
        token=token,
    )
