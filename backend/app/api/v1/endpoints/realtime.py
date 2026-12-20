"""Real-time WebSocket voice streaming, authorization token, and status endpoints."""

import secrets

from fastapi import APIRouter, Depends, Query, Request, WebSocket, status

from app.ai.realtime.session_manager import (
    RealtimeSessionManager,
    get_realtime_session_manager,
)
from app.core.config import Settings, get_settings
from app.core.exceptions import (
    AppAPIError,
    LLMConfigurationError,
    RealtimeDisabledError,
    RealtimeUnauthorizedError,
    STTConfigurationError,
    TTSConfigurationError,
)
from app.schemas.common import ErrorEnvelope
from app.schemas.realtime import (
    RealtimeStatusResponse,
    RealtimeTokenRequest,
    RealtimeTokenResponse,
)

router = APIRouter(prefix="/ai/voice/realtime", tags=["AI Realtime Voice"])


def _is_allowed_origin(origin: str | None, allowed_origins: list[str]) -> bool:
    """Enforce explicit HTTP/WebSocket Origin allowlist preventing cross-site hijacking."""
    if not origin:
        return False
    normalized = origin.strip().rstrip("/")
    allowed_set = {item.strip().rstrip("/") for item in allowed_origins if item.strip()}
    return normalized in allowed_set


def _has_required_credentials(settings: Settings) -> tuple[bool, str | None]:
    if not settings.GEMINI_API_KEY.strip():
        return False, "GEMINI_API_KEY is not configured."
    if not settings.ELEVENLABS_API_KEY.strip():
        return False, "ELEVENLABS_API_KEY is not configured."
    voice_configured = any(
        bool(v.strip())
        for v in (
            settings.TTS_VOICE_ID,
            settings.TTS_VOICE_LOGISTICS_ID,
            settings.TTS_VOICE_DRIVER_ID,
            settings.TTS_VOICE_FLEET_OPS_ID,
            settings.TTS_VOICE_CUSTOMER_ID,
        )
    )
    if not voice_configured:
        return False, "TTS_VOICE_ID is not configured."
    return True, None


@router.get(
    "/status",
    response_model=RealtimeStatusResponse,
    summary="Inspect real-time voice feature gate, configuration readiness & active quotas",
)
async def get_realtime_status(
    request: Request,
    manager: RealtimeSessionManager = Depends(get_realtime_session_manager),  # noqa: B008
) -> RealtimeStatusResponse:
    """Return honest capability and capacity snapshot without probing paid provider APIs."""
    app_settings = getattr(request.app.state, "settings", None)
    settings: Settings = app_settings if isinstance(app_settings, Settings) else get_settings()

    ready_creds, _ = _has_required_credentials(settings)
    if not settings.REALTIME_VOICE_ENABLED:
        status_label = "disabled"
    elif not ready_creds:
        status_label = "not_configured"
    else:
        status_label = "ready_unverified"

    snap = manager.usage_limiter.snapshot()
    return RealtimeStatusResponse(
        enabled=settings.REALTIME_VOICE_ENABLED,
        status=status_label,  # type: ignore[arg-type]
        stt_model=settings.REALTIME_STT_MODEL,
        tts_model=settings.REALTIME_TTS_MODEL,
        audio_format=settings.REALTIME_AUDIO_FORMAT,
        tts_output_format=settings.REALTIME_TTS_OUTPUT_FORMAT,
        active_sessions=snap["active_sessions"],
        max_concurrent_sessions=snap["max_concurrent_sessions"],
        daily_audio_seconds_used=snap["daily_audio_seconds_used"],
        daily_audio_seconds_budget=snap["daily_audio_seconds_budget"],
        daily_characters_used=snap["daily_characters_used"],
        daily_character_budget=snap["daily_character_budget"],
    )


@router.post(
    "/token",
    response_model=RealtimeTokenResponse,
    summary="Issue short-lived signed session token authorizing WebSocket connection",
    responses={
        403: {"model": ErrorEnvelope, "description": "Realtime disabled or origin rejected"},
        429: {"model": ErrorEnvelope, "description": "Concurrency, rate, or daily budget limit"},
        503: {"model": ErrorEnvelope, "description": "Gemini or ElevenLabs credentials missing"},
    },
)
async def create_realtime_token(
    request: Request,
    payload: RealtimeTokenRequest | None = None,
    manager: RealtimeSessionManager = Depends(get_realtime_session_manager),  # noqa: B008
) -> RealtimeTokenResponse:
    """Validate gating, origin, credentials & quotas before minting HMAC WebSocket token."""
    app_settings = getattr(request.app.state, "settings", None)
    settings: Settings = app_settings if isinstance(app_settings, Settings) else get_settings()

    if not settings.REALTIME_VOICE_ENABLED:
        raise RealtimeDisabledError()

    origin = request.headers.get("origin")
    if origin is not None and not _is_allowed_origin(origin, settings.CORS_ORIGINS):
        raise AppAPIError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ORIGIN_FORBIDDEN",
            message="Origin is not permitted for real-time voice sessions.",
        )

    if not settings.GEMINI_API_KEY.strip():
        raise LLMConfigurationError("GEMINI_API_KEY is not configured.")
    if not settings.ELEVENLABS_API_KEY.strip():
        raise STTConfigurationError("ELEVENLABS_API_KEY is not configured.")
    creds_ok, cred_msg = _has_required_credentials(settings)
    if not creds_ok:
        raise TTSConfigurationError(cred_msg or "TTS_VOICE_ID is not configured.")

    _ = payload or RealtimeTokenRequest()
    client_host = request.client.host if request.client else "unknown"
    realtime_sid = f"rt_{secrets.token_urlsafe(12)}"
    token = manager.usage_limiter.mint_session_token(
        realtime_session_id=realtime_sid,
        origin=(origin or "").rstrip("/"),
        client_host=client_host,
        ttl_seconds=settings.REALTIME_SESSION_TOKEN_TTL_SECONDS,
    )

    ws_path = f"{settings.API_V1_PREFIX}/ai/voice/realtime"
    return RealtimeTokenResponse(
        token=token,
        realtime_session_id=realtime_sid,
        websocket_path=ws_path,
        expires_in_seconds=settings.REALTIME_SESSION_TOKEN_TTL_SECONDS,
        stt_model=settings.REALTIME_STT_MODEL,
        tts_model=settings.REALTIME_TTS_MODEL,
        audio_format=settings.REALTIME_AUDIO_FORMAT,
        tts_output_format=settings.REALTIME_TTS_OUTPUT_FORMAT,
        commit_strategy=settings.REALTIME_COMMIT_STRATEGY,
        vad_silence_threshold_seconds=settings.VAD_SILENCE_THRESHOLD_SECONDS,
        max_session_seconds=settings.REALTIME_MAX_SESSION_SECONDS,
        max_turns=settings.REALTIME_MAX_TURNS,
    )


@router.websocket("")
async def websocket_realtime_voice(
    websocket: WebSocket,
    token: str = Query(default=""),
    language: str = Query(default="en-IN"),
    voice_profile: str = Query(default="logistics_assistant"),
) -> None:
    """Bidirectional WS /api/v1/ai/voice/realtime stream (PCM16 in, events & audio out)."""
    app_settings = getattr(websocket.app.state, "settings", None)
    settings: Settings = app_settings if isinstance(app_settings, Settings) else get_settings()
    manager = getattr(websocket.app.state, "realtime_manager", None)

    origin = websocket.headers.get("origin")
    if not _is_allowed_origin(origin, settings.CORS_ORIGINS):
        await websocket.close(code=1008, reason="Forbidden WebSocket origin")
        return

    if not settings.REALTIME_VOICE_ENABLED or not isinstance(manager, RealtimeSessionManager):
        await websocket.close(code=4403, reason="Realtime voice disabled")
        return

    try:
        verified = manager.usage_limiter.verify_and_consume_token(
            token=token,
            origin=(origin or "").strip().rstrip("/"),
            consume=True,
        )
        manager.usage_limiter.ensure_capacity_and_budgets()
    except RealtimeUnauthorizedError:
        await websocket.close(code=4401, reason="Unauthorized or expired realtime token")
        return
    except AppAPIError:
        await websocket.close(code=4429, reason="Realtime capacity or budget exceeded")
        return

    await websocket.accept()
    await manager.handle_websocket(
        websocket=websocket,
        session_id=verified.realtime_session_id,
        initial_language=language,
        initial_voice_profile=voice_profile,
    )
