"""FastAPI application factory and entrypoint for FleetVoice AI API."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.ai.agents.service import AgentOrchestrationService
from app.ai.approvals.service import build_approval_service
from app.ai.demo.service import PublicVoiceDemoService, build_public_demo_service
from app.ai.llm.service import build_chat_service
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.realtime.session_manager import (
    RealtimeSessionManager,
    build_realtime_session_manager,
)
from app.ai.speech.pipeline import VoiceConversationPipeline
from app.ai.speech.service import build_speech_service, build_tts_service
from app.api.v1.router import api_v1_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.db.async_session import dispose_async_db_engine, init_async_db_engine
from app.db.session import dispose_db_engine, init_db_engine
from app.middleware.logging import RequestLoggingMiddleware
from app.middleware.request_id import RequestIDMiddleware
from app.schemas.common import ErrorEnvelope
from app.schemas.health import RootStatusResponse

logger = logging.getLogger("fleetvoice.api")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Initialize SQLAlchemy engine configuration lazily and dispose pools on shutdown."""
    settings: Settings = app.state.settings
    init_db_engine(settings)
    init_async_db_engine(settings)
    logger.info(
        "Starting %s v%s in %s mode",
        settings.APP_NAME,
        settings.APP_VERSION,
        settings.APP_ENV,
    )
    yield
    realtime_mgr = getattr(app.state, "realtime_manager", None)
    if isinstance(realtime_mgr, RealtimeSessionManager):
        await realtime_mgr.connection_manager.close_all()
    demo_svc = getattr(app.state, "demo_service", None)
    if isinstance(demo_svc, PublicVoiceDemoService):
        await demo_svc.realtime_manager.connection_manager.close_all()
    dispose_db_engine()
    await dispose_async_db_engine()
    logger.info("Shutting down %s", settings.APP_NAME)


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    """Create and configure a modular FastAPI instance."""
    settings = custom_settings or get_settings()
    configure_logging(service_name=settings.APP_NAME, log_level=settings.LOG_LEVEL)

    docs_url = "/docs" if settings.docs_enabled else None
    redoc_url = "/redoc" if settings.docs_enabled else None
    openapi_url = "/openapi.json" if settings.docs_enabled else None

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Backend API foundation for FleetVoice AI — multi-tenant, voice-first "
            "logistics operations platform."
        ),
        lifespan=lifespan,
        docs_url=docs_url,
        redoc_url=redoc_url,
        openapi_url=openapi_url,
        responses={
            422: {"model": ErrorEnvelope, "description": "Validation Error"},
            500: {"model": ErrorEnvelope, "description": "Internal Server Error"},
        },
    )
    chat_service = build_chat_service(settings)
    memory_manager = UnifiedConversationMemoryManager(
        settings=settings,
        store=chat_service.memory_store,
        llm_provider=chat_service.provider,
    )
    chat_service._memory_manager = memory_manager
    agent_service = AgentOrchestrationService(
        settings=settings,
        provider=chat_service.provider,
        memory_store=chat_service.memory_store,
        language_registry=chat_service.language_registry,
        language_detector=chat_service.language_detector,
        language_context=chat_service.language_context,
        memory_manager=memory_manager,
    )
    speech_service = build_speech_service(settings, chat_service=chat_service)
    tts_service = build_tts_service(settings)
    application.state.settings = settings
    application.state.chat_service = chat_service
    application.state.memory_manager = memory_manager
    application.state.agent_service = agent_service
    application.state.speech_service = speech_service
    application.state.tts_service = tts_service
    application.state.voice_pipeline = VoiceConversationPipeline(
        settings=settings,
        stt_service=speech_service,
        chat_service=chat_service,
        tts_service=tts_service,
        agent_service=agent_service,
    )
    application.state.realtime_manager = build_realtime_session_manager(
        settings,
        chat_service=chat_service,
        agent_service=agent_service,
    )
    application.state.demo_service = build_public_demo_service(settings)
    approval_service = build_approval_service(settings)
    approval_service.attach_runtime_links(
        graph_provider=lambda: agent_service.graph,
        memory_manager=memory_manager,
    )
    application.state.approval_service = approval_service

    # CORS uses explicit allow_origins rather than wildcard '*' when credentials are enabled
    combined_origins = list(dict.fromkeys([*settings.CORS_ORIGINS, *settings.DEMO_ALLOWED_ORIGINS]))
    application.add_middleware(
        CORSMiddleware,
        allow_origins=combined_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "X-Request-ID",
            "X-Demo-Token",
            "X-Session-ID",
            "X-Reviewer-Token",
        ],
        expose_headers=[
            "X-Request-ID",
            "X-Audio-Format",
            "X-Audio-Bytes",
            "X-TTS-Provider",
            "X-TTS-Model",
            "X-TTS-Voice-Profile",
            "X-TTS-Latency-Ms",
            "X-TTS-Character-Count",
            "X-TTS-Estimated-Credits",
        ],
    )
    # Starlette executes added middlewares in reverse order: RequestID runs outermost
    application.add_middleware(RequestLoggingMiddleware)
    application.add_middleware(RequestIDMiddleware)

    register_exception_handlers(application, debug=settings.DEBUG)
    application.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)

    @application.get(
        "/",
        response_model=RootStatusResponse,
        tags=["Root"],
        summary="Root service status",
    )
    async def get_root() -> RootStatusResponse:
        """Identify the running FleetVoice AI API service."""
        return RootStatusResponse(
            service=settings.APP_NAME,
            version=settings.APP_VERSION,
            status="running",
        )

    return application


app = create_app()
