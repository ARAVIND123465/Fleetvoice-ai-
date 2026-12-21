"""Manager coordinating active realtime WebSocket sessions & dependency factories."""

import logging
from collections.abc import Callable
from typing import Literal

from fastapi import Request, WebSocket

from app.ai.agents.service import AgentOrchestrationService
from app.ai.llm.service import LogisticsChatService, build_chat_service
from app.ai.realtime.connection_manager import RealtimeConnectionManager
from app.ai.realtime.conversation_pipeline import RealtimeConversationPipeline
from app.ai.realtime.elevenlabs_realtime_stt import (
    BaseRealtimeSTTClient,
    ElevenLabsRealtimeSTTClient,
)
from app.ai.realtime.session import RealtimeSession
from app.ai.realtime.streaming_tts import BaseStreamingTTSClient, ElevenLabsStreamingTTSClient
from app.ai.realtime.usage_limiter import RealtimeUsageLimiter
from app.ai.speech.base import BaseTTSProvider
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.ai.speech.voice_registry import VoiceProfileRegistry
from app.core.config import Settings, get_settings

logger = logging.getLogger("fleetvoice.api.realtime.manager")


class RealtimeSessionManager:
    """Builds and tracks active real-time WebSocket voice sessions cleanly."""

    def __init__(
        self,
        *,
        settings: Settings,
        chat_service: LogisticsChatService,
        voice_registry: VoiceProfileRegistry,
        usage_limiter: RealtimeUsageLimiter,
        connection_manager: RealtimeConnectionManager,
        stt_client_factory=None,
        streaming_tts_client: BaseStreamingTTSClient | None = None,
        batch_tts_client: BaseTTSProvider | None = None,
        agent_service: AgentOrchestrationService | None = None,
        agent_scope: Literal["internal", "public_demo"] = "internal",
    ) -> None:
        self._settings = settings
        self._chat_service = chat_service
        self._voice_registry = voice_registry
        self._usage_limiter = usage_limiter
        self._connections = connection_manager
        self._agent_service = agent_service
        self._agent_scope = agent_scope
        self._stt_factory = stt_client_factory or self._default_stt_factory
        self._streaming_tts = streaming_tts_client or ElevenLabsStreamingTTSClient(
            api_key=settings.ELEVENLABS_API_KEY,
            base_url=settings.ELEVENLABS_BASE_URL,
            timeout_seconds=settings.TTS_TIMEOUT_SECONDS,
            max_audio_bytes=settings.TTS_MAX_AUDIO_RESPONSE_BYTES,
            enable_logging=settings.TTS_ENABLE_LOGGING,
        )
        self._batch_tts = batch_tts_client or ElevenLabsTTSProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            base_url=settings.ELEVENLABS_BASE_URL,
            timeout_seconds=settings.TTS_TIMEOUT_SECONDS,
            max_retries=settings.TTS_MAX_RETRIES,
            max_audio_bytes=settings.TTS_MAX_AUDIO_RESPONSE_BYTES,
            enable_logging=settings.TTS_ENABLE_LOGGING,
        )

    def _default_stt_factory(self) -> BaseRealtimeSTTClient:
        return ElevenLabsRealtimeSTTClient(
            api_key=self._settings.ELEVENLABS_API_KEY,
            open_timeout_seconds=10.0,
        )

    @property
    def usage_limiter(self) -> RealtimeUsageLimiter:
        return self._usage_limiter

    @property
    def connection_manager(self) -> RealtimeConnectionManager:
        return self._connections

    async def handle_websocket(
        self,
        *,
        websocket: WebSocket,
        session_id: str,
        initial_language: str = "en-IN",
        initial_voice_profile: str = "logistics_assistant",
        conversation_session_id: str | None = None,
        on_turn_recorded: Callable[[int, int, int], None] | None = None,
        on_state_change: Callable[[str], None] | None = None,
        on_audio_seconds: Callable[[float], None] | None = None,
        max_session_seconds_override: int | None = None,
        max_turns_override: int | None = None,
    ) -> None:
        """Acquire concurrency slot, run session loop, and guarantee complete teardown."""
        self._usage_limiter.acquire_session_slot(session_id)
        await self._connections.register(session_id, websocket)

        pipeline = RealtimeConversationPipeline(
            settings=self._settings,
            chat_service=self._chat_service,
            streaming_tts=self._streaming_tts,
            voice_registry=self._voice_registry,
            usage_limiter=self._usage_limiter,
            batch_tts=self._batch_tts,
            agent_service=self._agent_service,
            agent_scope=self._agent_scope,
            on_turn_recorded=on_turn_recorded,
        )
        session = RealtimeSession(
            session_id=session_id,
            websocket=websocket,
            settings=self._settings,
            stt_client=self._stt_factory(),
            chat_service=self._chat_service,
            pipeline=pipeline,
            usage_limiter=self._usage_limiter,
            initial_language=initial_language,
            initial_voice_profile=initial_voice_profile,
            conversation_session_id=conversation_session_id,
            on_state_change=on_state_change,
            on_audio_seconds=on_audio_seconds,
            max_session_seconds_override=max_session_seconds_override,
            max_turns_override=max_turns_override,
        )
        try:
            await session.run()
        finally:
            await self._connections.unregister(session_id)
            self._usage_limiter.release_session_slot(session_id)


def build_realtime_session_manager(
    settings: Settings | None = None,
    *,
    chat_service: LogisticsChatService | None = None,
    stt_client_factory=None,
    streaming_tts_client: BaseStreamingTTSClient | None = None,
    batch_tts_client: BaseTTSProvider | None = None,
    agent_service: AgentOrchestrationService | None = None,
    agent_scope: Literal["internal", "public_demo"] = "internal",
) -> RealtimeSessionManager:
    """Construct app-scoped RealtimeSessionManager cleanly from Settings."""
    cfg = settings or get_settings()
    resolved_chat = chat_service or build_chat_service(cfg)
    registry = VoiceProfileRegistry(settings=cfg, ttl_seconds=cfg.TTS_VOICE_CACHE_TTL_SECONDS)
    limiter = RealtimeUsageLimiter(
        secret_key=cfg.REALTIME_SESSION_SECRET,
        max_concurrent_sessions=cfg.REALTIME_MAX_CONCURRENT_SESSIONS,
        rate_limit_connections=cfg.REALTIME_CLIENT_RATE_LIMIT,
        rate_window_seconds=cfg.REALTIME_CLIENT_RATE_WINDOW_SECONDS,
        daily_audio_seconds_budget=cfg.REALTIME_DAILY_AUDIO_SECONDS_BUDGET,
        daily_character_budget=cfg.REALTIME_DAILY_CHARACTER_BUDGET,
    )
    return RealtimeSessionManager(
        settings=cfg,
        chat_service=resolved_chat,
        voice_registry=registry,
        usage_limiter=limiter,
        connection_manager=RealtimeConnectionManager(),
        stt_client_factory=stt_client_factory,
        streaming_tts_client=streaming_tts_client,
        batch_tts_client=batch_tts_client,
        agent_service=agent_service,
        agent_scope=agent_scope,
    )


def get_realtime_session_manager(request: Request) -> RealtimeSessionManager:
    """HTTP FastAPI dependency returning app-scoped RealtimeSessionManager."""
    mgr = getattr(request.app.state, "realtime_manager", None)
    if isinstance(mgr, RealtimeSessionManager):
        return mgr
    app_settings = getattr(request.app.state, "settings", None)
    chat_svc = getattr(request.app.state, "chat_service", None)
    agent_svc = getattr(request.app.state, "agent_service", None)
    created = build_realtime_session_manager(
        app_settings if isinstance(app_settings, Settings) else None,
        chat_service=chat_svc if isinstance(chat_svc, LogisticsChatService) else None,
        agent_service=agent_svc if isinstance(agent_svc, AgentOrchestrationService) else None,
    )
    request.app.state.realtime_manager = created
    return created
