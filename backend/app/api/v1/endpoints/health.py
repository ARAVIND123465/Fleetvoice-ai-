"""Health, liveness, database connectivity, and readiness inspection endpoints."""

from fastapi import APIRouter, Request, Response, status

from app.ai.speech.audio_validator import ENABLED_AUDIO_FORMATS
from app.core.config import Settings, get_settings
from app.db.health import check_async_database_health
from app.db.session import check_database_connectivity
from app.schemas.health import (
    AsyncDatabaseHealthResponse,
    DatabaseHealthResponse,
    HealthStatusResponse,
    LivenessResponse,
    LLMProviderHealth,
    ReadinessDependencies,
    ReadinessResponse,
    RealtimeVoiceHealth,
    STTProviderHealth,
    TTSProviderHealth,
)

router = APIRouter(prefix="/health", tags=["Health"])


@router.get(
    "",
    response_model=HealthStatusResponse,
    summary="API application health check",
)
async def get_health(request: Request) -> HealthStatusResponse:
    """Return service identification, runtime env, and LLM/STT/TTS configuration states."""
    app_settings = getattr(request.app.state, "settings", None)
    settings: Settings = app_settings if isinstance(app_settings, Settings) else get_settings()
    key_configured = bool(settings.GEMINI_API_KEY.strip())
    stt_key_configured = bool(settings.ELEVENLABS_API_KEY.strip())
    tts_voice_configured = any(
        bool(v.strip())
        for v in (
            settings.TTS_VOICE_ID,
            settings.TTS_VOICE_LOGISTICS_ID,
            settings.TTS_VOICE_DRIVER_ID,
            settings.TTS_VOICE_FLEET_OPS_ID,
            settings.TTS_VOICE_CUSTOMER_ID,
        )
    )
    if not stt_key_configured:
        tts_status = "not_configured"
    elif not tts_voice_configured:
        tts_status = "voice_not_configured"
    else:
        tts_status = "configured_unverified"

    realtime_ready = (
        settings.REALTIME_VOICE_ENABLED
        and key_configured
        and stt_key_configured
        and tts_voice_configured
    )
    if not settings.REALTIME_VOICE_ENABLED:
        realtime_status = "disabled"
    elif not realtime_ready:
        realtime_status = "not_configured"
    else:
        realtime_status = "configured_unverified"

    return HealthStatusResponse(
        status="healthy",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        llm_provider=LLMProviderHealth(
            provider="gemini",
            model=settings.GEMINI_MODEL,
            configured=key_configured,
            connectivity_verified=False,
            status="configured_unverified" if key_configured else "not_configured",
        ),
        stt_provider=STTProviderHealth(
            provider="elevenlabs",
            model=settings.STT_MODEL,
            configured=stt_key_configured,
            connectivity_verified=False,
            status="configured_unverified" if stt_key_configured else "not_configured",
            supported_formats=sorted(ENABLED_AUDIO_FORMATS.keys()),
            max_duration_seconds=settings.STT_MAX_AUDIO_DURATION_SECONDS,
        ),
        tts_provider=TTSProviderHealth(
            provider="elevenlabs",
            model=settings.TTS_MODEL,
            output_format=settings.TTS_OUTPUT_FORMAT,
            configured=stt_key_configured and tts_voice_configured,
            voice_configured=tts_voice_configured,
            connectivity_verified=False,
            status=tts_status,  # type: ignore[arg-type]
        ),
        realtime_voice=RealtimeVoiceHealth(
            enabled=settings.REALTIME_VOICE_ENABLED,
            stt_model=settings.REALTIME_STT_MODEL,
            tts_model=settings.REALTIME_TTS_MODEL,
            audio_format=settings.REALTIME_AUDIO_FORMAT,
            connectivity_verified=False,
            status=realtime_status,  # type: ignore[arg-type]
        ),
    )


@router.get(
    "/live",
    response_model=LivenessResponse,
    summary="Process liveness probe",
)
async def get_liveness() -> LivenessResponse:
    """Confirm the FastAPI HTTP process is alive and responsive."""
    settings = get_settings()
    return LivenessResponse(
        status="alive",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
    )


@router.get(
    "/database",
    response_model=AsyncDatabaseHealthResponse,
    summary="Async PostgreSQL health probe with latency measurement",
    responses={
        503: {
            "model": AsyncDatabaseHealthResponse,
            "description": "Enabled PostgreSQL database is unavailable.",
        }
    },
)
async def get_async_database_health(
    request: Request,
    response: Response,
) -> AsyncDatabaseHealthResponse:
    """Execute lightweight async SELECT 1 and distinguish disabled vs unavailable states."""
    app_settings = getattr(request.app.state, "settings", None)
    settings: Settings = app_settings if isinstance(app_settings, Settings) else get_settings()
    result = await check_async_database_health(settings)
    if result.status == "unavailable":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return AsyncDatabaseHealthResponse(
        status=result.status,
        database=result.database,
        connected=result.connected,
        latency_ms=result.latency_ms,
        timestamp=result.timestamp,
    )


@router.get(
    "/db",
    response_model=DatabaseHealthResponse,
    summary="PostgreSQL database connectivity probe",
    responses={
        503: {
            "model": DatabaseHealthResponse,
            "description": "PostgreSQL database connectivity check failed.",
        }
    },
)
def get_database_health(response: Response) -> DatabaseHealthResponse:
    """Run live SQLAlchemy SELECT 1 probe via Psycopg 3 without leaking credentials."""
    connected, detail = check_database_connectivity()
    if not connected:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return DatabaseHealthResponse(
        status="healthy" if connected else "unhealthy",
        database="postgresql",
        architecture="sync_sqlalchemy_psycopg3",
        connected=connected,
        pool_pre_ping=True,
        detail=detail if not connected else "PostgreSQL connection verified via SELECT 1.",
    )


@router.get(
    "/ready",
    response_model=ReadinessResponse,
    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
    summary="Infrastructure readiness probe",
    responses={
        503: {
            "model": ReadinessResponse,
            "description": (
                "One or more infrastructure dependencies are unavailable or unconfigured."
            ),
        }
    },
)
def get_readiness(response: Response) -> ReadinessResponse:
    """Probe PostgreSQL connectivity and report unconfigured Redis/Celery honestly."""
    settings = get_settings()
    db_connected, db_detail = check_database_connectivity()
    response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    message = (
        "PostgreSQL is reachable, while Redis and Celery remain unconfigured."
        if db_connected
        else f"{db_detail} Redis and Celery remain unconfigured."
    )

    return ReadinessResponse(
        status="not_ready",
        ready=False,
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        message=message,
        dependencies=ReadinessDependencies(
            postgresql="healthy" if db_connected else "unhealthy",
            redis="not_configured",
            celery="not_configured",
        ),
    )
