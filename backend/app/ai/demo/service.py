"""Public Let's Talk Voice AI Demo orchestration isolated from internal app state."""

import logging

import anyio
from fastapi import Request, WebSocket

from app.ai.agents.service import AgentOrchestrationService
from app.ai.demo.session_store import DemoSessionManagerStore
from app.ai.language.context_manager import ConversationLanguageContextManager
from app.ai.language.detector import LanguageDetector
from app.ai.language.language_mapper import (
    APP_TO_ELEVENLABS_LANGUAGE,
    map_bcp47_to_llm_language,
    normalize_to_app_bcp47,
    resolve_provider_language_code,
)
from app.ai.language.language_registry import LanguageRegistry
from app.ai.language.voice_router import VoiceRoutingService
from app.ai.llm.base import BaseLLMProvider
from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.llm.service import LogisticsChatService, SlidingWindowRateLimiter
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.prompts.public_demo_prompt import build_public_demo_system_prompt
from app.ai.realtime.connection_manager import RealtimeConnectionManager
from app.ai.realtime.elevenlabs_realtime_stt import ElevenLabsRealtimeSTTClient
from app.ai.realtime.session_manager import RealtimeSessionManager
from app.ai.realtime.streaming_tts import BaseStreamingTTSClient, ElevenLabsStreamingTTSClient
from app.ai.realtime.usage_limiter import RealtimeUsageLimiter
from app.ai.speech.audio_response import encode_audio_base64
from app.ai.speech.audio_validator import validate_audio_bytes
from app.ai.speech.base import BaseSTTProvider, BaseTTSProvider
from app.ai.speech.elevenlabs_stt import ElevenLabsSTTProvider
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.ai.speech.service import (
    SpeechToTextService,
    SpeechUsageGuard,
    TextToSpeechService,
    TTSUsageGuard,
)
from app.ai.speech.text_normalizer import normalize_text_for_speech
from app.ai.speech.voice_registry import VoiceProfileRegistry
from app.core.config import Settings, get_settings
from app.core.exceptions import (
    AppAPIError,
    LLMConfigurationError,
    PublicDemoDisabledError,
    UnsupportedLanguageError,
)
from app.schemas.agent import AgentRunRequest
from app.schemas.chat import ChatRequest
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
from app.schemas.speech import VoicePipelineLatencies

logger = logging.getLogger("fleetvoice.api.demo")


class PublicVoiceDemoService:
    """Self-contained public demo orchestrator reusing providers cleanly with zero shared memory."""

    def __init__(
        self,
        *,
        settings: Settings,
        llm_provider: BaseLLMProvider,
        stt_provider: BaseSTTProvider,
        tts_provider: BaseTTSProvider,
        streaming_tts_client: BaseStreamingTTSClient,
        realtime_stt_factory=None,
    ) -> None:
        self._settings = settings
        self._memory = InMemoryConversationStore(
            max_messages_per_session=max(settings.DEMO_MAX_TURNS * 2, 12),
            ttl_seconds=settings.DEMO_MAX_SESSION_SECONDS + 120,
            max_active_sessions=max(settings.DEMO_DAILY_SESSION_LIMIT, 50),
            demo_ttl_seconds=settings.DEMO_MAX_SESSION_SECONDS + 120,
            demo_max_turns=settings.DEMO_MAX_TURNS,
        )
        self._memory_manager = UnifiedConversationMemoryManager(
            settings=settings,
            store=self._memory,
            llm_provider=llm_provider,
        )
        self._lang_registry = LanguageRegistry(settings)
        self._lang_detector = LanguageDetector(
            self._lang_registry,
            auto_detection_enabled=settings.AUTO_LANGUAGE_DETECTION,
        )
        self._lang_context = ConversationLanguageContextManager(
            default_language=self._lang_registry.default_language,
            ttl_seconds=max(settings.DEMO_MAX_SESSION_SECONDS + 120, 300),
            max_active_sessions=max(settings.DEMO_DAILY_SESSION_LIMIT, 50),
        )
        self._chat = LogisticsChatService(
            provider=llm_provider,
            memory_store=self._memory,
            rate_limiter=SlidingWindowRateLimiter(
                max_requests=max(settings.DEMO_MAX_TURNS * 4, 20),
                window_seconds=60,
            ),
            language_registry=self._lang_registry,
            language_detector=self._lang_detector,
            language_context=self._lang_context,
            switch_confirmation=settings.LANGUAGE_SWITCH_CONFIRMATION,
            prompt_builder=build_public_demo_system_prompt,
            memory_manager=self._memory_manager,
        )
        # Restricted public-demo agent instance sharing ONLY demo memory & public_demo scope
        self._agent_service = AgentOrchestrationService(
            settings=settings,
            provider=llm_provider,
            memory_store=self._memory,
            language_registry=self._lang_registry,
            language_detector=self._lang_detector,
            language_context=self._lang_context,
            memory_manager=self._memory_manager,
            rate_limiter=SlidingWindowRateLimiter(
                max_requests=max(settings.DEMO_MAX_TURNS * 4, 20),
                window_seconds=60,
            ),
        )
        self._stt_guard = SpeechUsageGuard(
            max_concurrent_requests=max(settings.DEMO_MAX_CONCURRENT_SESSIONS, 1),
            rate_limit_requests=max(settings.DEMO_MAX_TURNS * 2, 10),
            rate_limit_window_seconds=60,
            estimated_seconds_budget=settings.DEMO_DAILY_AUDIO_SECONDS_BUDGET,
        )
        self._stt_service = SpeechToTextService(
            settings=settings,
            stt_provider=stt_provider,
            usage_guard=self._stt_guard,
            chat_service=self._chat,
        )
        self._voice_registry = VoiceProfileRegistry(
            settings=settings,
            ttl_seconds=settings.TTS_VOICE_CACHE_TTL_SECONDS,
        )
        self._tts_guard = TTSUsageGuard(
            max_concurrent_requests=max(settings.DEMO_MAX_CONCURRENT_SESSIONS, 1),
            rate_limit_requests=max(settings.DEMO_MAX_TURNS * 2, 10),
            rate_limit_window_seconds=60,
            daily_character_budget=settings.DEMO_DAILY_CHARACTER_BUDGET,
        )
        self._tts_service = TextToSpeechService(
            settings=settings,
            tts_provider=tts_provider,
            usage_guard=self._tts_guard,
            voice_registry=self._voice_registry,
        )
        self._session_store = DemoSessionManagerStore(
            secret_key=settings.DEMO_SESSION_SECRET,
            max_session_seconds=settings.DEMO_MAX_SESSION_SECONDS,
            max_turns=settings.DEMO_MAX_TURNS,
            max_concurrent_sessions=settings.DEMO_MAX_CONCURRENT_SESSIONS,
            max_sessions_per_ip_per_hour=settings.DEMO_MAX_SESSIONS_PER_IP_PER_HOUR,
            daily_session_limit=settings.DEMO_DAILY_SESSION_LIMIT,
            token_ttl_seconds=settings.DEMO_SESSION_TOKEN_TTL_SECONDS,
            daily_audio_seconds_budget=settings.DEMO_DAILY_AUDIO_SECONDS_BUDGET,
            daily_character_budget=settings.DEMO_DAILY_CHARACTER_BUDGET,
        )

        # Dedicated realtime WS pipeline for /api/v1/demo/voice using demo prompt & isolated budgets
        self._demo_rt_limiter = RealtimeUsageLimiter(
            secret_key=settings.DEMO_SESSION_SECRET,
            max_concurrent_sessions=settings.DEMO_MAX_CONCURRENT_SESSIONS,
            rate_limit_connections=max(settings.DEMO_MAX_SESSIONS_PER_IP_PER_HOUR * 2, 5),
            rate_window_seconds=60,
            daily_audio_seconds_budget=settings.DEMO_DAILY_AUDIO_SECONDS_BUDGET,
            daily_character_budget=settings.DEMO_DAILY_CHARACTER_BUDGET,
        )
        demo_rt_settings = settings.model_copy(
            update={
                "REALTIME_MAX_SESSION_SECONDS": settings.DEMO_MAX_SESSION_SECONDS,
                "REALTIME_MAX_TURNS": settings.DEMO_MAX_TURNS,
                "REALTIME_MAX_TURN_SECONDS": settings.DEMO_MAX_TURN_SECONDS,
                "REALTIME_IDLE_TIMEOUT_SECONDS": settings.DEMO_IDLE_TIMEOUT_SECONDS,
                "REALTIME_MAX_CONCURRENT_SESSIONS": settings.DEMO_MAX_CONCURRENT_SESSIONS,
                "REALTIME_DAILY_AUDIO_SECONDS_BUDGET": settings.DEMO_DAILY_AUDIO_SECONDS_BUDGET,
                "REALTIME_DAILY_CHARACTER_BUDGET": settings.DEMO_DAILY_CHARACTER_BUDGET,
            }
        )
        self._rt_settings = demo_rt_settings
        self._realtime_manager = RealtimeSessionManager(
            settings=demo_rt_settings,
            chat_service=self._chat,
            voice_registry=self._voice_registry,
            usage_limiter=self._demo_rt_limiter,
            connection_manager=RealtimeConnectionManager(),
            stt_client_factory=realtime_stt_factory
            or (
                lambda: ElevenLabsRealtimeSTTClient(
                    api_key=settings.ELEVENLABS_API_KEY,
                    open_timeout_seconds=10.0,
                )
            ),
            streaming_tts_client=streaming_tts_client,
            batch_tts_client=tts_provider,
            agent_service=self._agent_service,
            agent_scope="public_demo",
        )

    @property
    def session_store(self) -> DemoSessionManagerStore:
        return self._session_store

    @property
    def realtime_manager(self) -> RealtimeSessionManager:
        return self._realtime_manager

    def _has_voice_id(self) -> bool:
        return any(
            bool(v.strip())
            for v in (
                self._settings.TTS_VOICE_ID,
                self._settings.TTS_VOICE_LOGISTICS_ID,
                self._settings.TTS_VOICE_DRIVER_ID,
                self._settings.TTS_VOICE_FLEET_OPS_ID,
                self._settings.TTS_VOICE_CUSTOMER_ID,
            )
        )

    def _capabilities(self) -> tuple[bool, bool, bool, bool]:
        llm_ok = bool(self._settings.GEMINI_API_KEY.strip())
        stt_ok = bool(self._settings.ELEVENLABS_API_KEY.strip())
        tts_ok = stt_ok and self._has_voice_id()
        realtime_ok = bool(self._settings.REALTIME_VOICE_ENABLED and llm_ok and stt_ok and tts_ok)
        return llm_ok, stt_ok, tts_ok, realtime_ok

    def get_status(self) -> DemoStatusResponse:
        """Report honest public demo enablement & configuration readiness."""
        llm_ok, stt_ok, tts_ok, realtime_ok = self._capabilities()
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            status_label = "disabled"
        elif not llm_ok:
            status_label = "not_configured"
        else:
            status_label = "ready_unverified"

        snap = self._session_store.status_snapshot()
        return DemoStatusResponse(
            enabled=self._settings.PUBLIC_VOICE_DEMO_ENABLED,
            status=status_label,  # type: ignore[arg-type]
            llm_configured=llm_ok,
            stt_configured=stt_ok,
            tts_configured=tts_ok,
            realtime_available=realtime_ok,
            turn_based_available=bool(llm_ok and stt_ok and tts_ok),
            text_fallback_available=llm_ok,
            stt_model=self._settings.STT_MODEL,
            realtime_stt_model=self._settings.REALTIME_STT_MODEL,
            tts_model=self._settings.TTS_MODEL,
            audio_format=self._settings.REALTIME_AUDIO_FORMAT,
            max_session_seconds=self._settings.DEMO_MAX_SESSION_SECONDS,
            max_turns=self._settings.DEMO_MAX_TURNS,
            max_turn_seconds=self._settings.DEMO_MAX_TURN_SECONDS,
            idle_timeout_seconds=self._settings.DEMO_IDLE_TIMEOUT_SECONDS,
            active_sessions=snap["active_sessions"],
            max_concurrent_sessions=snap["max_concurrent_sessions"],
            daily_sessions_used=snap["daily_sessions_used"],
            daily_session_limit=snap["daily_session_limit"],
            supported_languages=[d.app_code for d in self._lang_registry.list_languages()],
        )

    def is_allowed_origin(self, origin: str | None) -> bool:
        if not origin:
            return False
        normalized = origin.strip().rstrip("/")
        allowed = {o.strip().rstrip("/") for o in self._settings.DEMO_ALLOWED_ORIGINS if o.strip()}
        return normalized in allowed

    def create_session(
        self,
        *,
        payload: CreateDemoSessionRequest,
        origin: str | None,
        client_host: str,
    ) -> CreateDemoSessionResponse:
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            raise PublicDemoDisabledError()

        if origin is not None and not self.is_allowed_origin(origin):
            raise AppAPIError(
                status_code=403,
                code="ORIGIN_FORBIDDEN",
                message="Origin is not permitted to create public demo sessions.",
            )

        llm_ok, stt_ok, tts_ok, realtime_ok = self._capabilities()
        if not llm_ok:
            raise LLMConfigurationError("GEMINI_API_KEY is not configured for the public demo.")

        cleaned_lang = payload.language.strip()
        is_auto = cleaned_lang.lower() == "auto"
        norm_lang = (
            self._lang_registry.default_language
            if is_auto
            else (normalize_to_app_bcp47(cleaned_lang, allow_auto=False) or "en-IN")
        )
        if not self._lang_registry.is_supported(norm_lang):
            raise UnsupportedLanguageError(cleaned_lang)

        mode = "auto" if is_auto else "manual"
        record, token = self._session_store.create_session(
            language_preference=norm_lang,
            language_mode=mode,
            voice_profile=payload.voice_profile.strip() or "logistics_assistant",
            origin=(origin or "").strip().rstrip("/"),
            client_host=client_host,
        )
        self._memory.ensure_session(record.session_id, scope="public_demo")
        self._lang_context.init_or_get(
            record.session_id,
            initial_language=norm_lang,
            selection_mode=mode,
        )

        return CreateDemoSessionResponse(
            session_id=record.session_id,
            demo_token=token,
            token_expires_in_seconds=min(
                self._settings.DEMO_SESSION_TOKEN_TTL_SECONDS,
                self._settings.DEMO_MAX_SESSION_SECONDS + 30,
            ),
            created_at_epoch=record.created_at_epoch,
            expires_at_epoch=record.expires_at_epoch,
            max_session_seconds=self._settings.DEMO_MAX_SESSION_SECONDS,
            max_turns=record.max_turns,
            max_turn_seconds=self._settings.DEMO_MAX_TURN_SECONDS,
            idle_timeout_seconds=self._settings.DEMO_IDLE_TIMEOUT_SECONDS,
            language_preference="auto" if is_auto else norm_lang,
            language_mode=mode,
            voice_profile=record.voice_profile,
            realtime_available=realtime_ok,
            turn_based_available=bool(llm_ok and stt_ok and tts_ok),
            text_fallback_available=llm_ok,
            websocket_path=f"{self._settings.API_V1_PREFIX}/demo/voice",
        )

    def get_session_details(
        self,
        *,
        session_id: str,
        token: str,
        origin: str | None,
    ) -> DemoSessionDetailsResponse:
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            raise PublicDemoDisabledError()
        record = self._session_store.verify_token_and_get_session(
            session_id=session_id,
            token=token,
            origin=(origin or "").strip().rstrip("/") if origin else None,
            allow_expired_read=True,
        )
        return DemoSessionDetailsResponse(
            session_id=record.session_id,
            created_at_epoch=record.created_at_epoch,
            expires_at_epoch=record.expires_at_epoch,
            remaining_seconds=record.remaining_seconds(),
            language_preference=record.language_preference,
            language_mode="auto" if record.language_mode == "auto" else "manual",
            voice_profile=record.voice_profile,
            turn_count=record.turn_count,
            max_turns=record.max_turns,
            audio_seconds_used=record.audio_seconds_used,
            llm_prompt_tokens=record.llm_prompt_tokens,
            llm_candidates_tokens=record.llm_candidates_tokens,
            tts_characters_used=record.tts_characters_used,
            connection_state=record.connection_state,
            transport_mode=(
                record.transport_mode
                if record.transport_mode in ("realtime", "turn_based", "text")
                else "realtime"
            ),
            expired=record.is_expired(),
        )

    def delete_session(
        self,
        *,
        session_id: str,
        token: str,
        origin: str | None,
    ) -> DeleteDemoSessionResponse:
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            raise PublicDemoDisabledError()
        self._session_store.verify_token_and_get_session(
            session_id=session_id,
            token=token,
            origin=(origin or "").strip().rstrip("/") if origin else None,
            allow_expired_read=True,
        )
        closed = self._session_store.close_session(session_id, token=token)
        self._memory.reset_session(session_id)
        self._lang_context.reset_session(session_id)
        self._agent_service.reset_session(session_id=session_id, scope="public_demo")
        return DeleteDemoSessionResponse(
            session_id=session_id,
            closed=closed,
            message="Public demo session closed and temporary memory cleared.",
        )

    def update_language(
        self,
        *,
        session_id: str,
        token: str,
        origin: str | None,
        payload: UpdateDemoLanguageRequest,
    ) -> UpdateSessionLanguageResponse:
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            raise PublicDemoDisabledError()
        record = self._session_store.verify_token_and_get_session(
            session_id=session_id,
            token=token,
            origin=(origin or "").strip().rstrip("/") if origin else None,
        )

        cleaned = payload.preferred_language.strip()
        if cleaned.lower() == "auto":
            mode = "auto"
            target_lang = record.language_preference or self._lang_registry.default_language
        else:
            target_lang = normalize_to_app_bcp47(cleaned, allow_auto=False) or ""
            if not self._lang_registry.is_supported(target_lang):
                raise UnsupportedLanguageError(cleaned)
            mode = payload.mode or "manual"

        self._lang_context.set_preference(
            session_id,
            preferred_language=target_lang,
            selection_mode=mode,  # type: ignore[arg-type]
            source="manual_selection",
            reason="public_demo_language_update",
        )
        record.language_preference = target_lang
        record.language_mode = mode
        if payload.voice_profile:
            record.voice_profile = payload.voice_profile

        voice_router = VoiceRoutingService(
            settings=self._settings,
            language_registry=self._lang_registry,
            voice_registry=self._voice_registry,
        )
        route = voice_router.route_for_language(
            language_bcp47=target_lang,
            voice_profile=record.voice_profile,
            for_realtime=False,
        )
        return UpdateSessionLanguageResponse(
            session_id=session_id,
            preferred_language=target_lang,
            language_mode=mode,  # type: ignore[arg-type]
            supported=True,
            voice_available=route.voice_available,
            tts_model=route.model_id,
            streaming_supported=route.streaming_supported,
            limitation_note=route.limitation_note,
        )

    async def handle_text_turn(
        self,
        *,
        session_id: str,
        token: str,
        origin: str | None,
        payload: DemoTextTurnRequest,
        client_key: str,
    ) -> DemoTextTurnResponse:
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            raise PublicDemoDisabledError()
        record = self._session_store.verify_token_and_get_session(
            session_id=session_id,
            token=token,
            origin=(origin or "").strip().rstrip("/") if origin else None,
        )
        self._session_store.reserve_turn_slot(session_id)
        self._session_store.update_state(session_id, "processing")

        req_lang = payload.language or (
            "auto" if record.language_mode == "auto" else record.language_preference
        )
        req_mode = payload.language_mode or (
            "auto" if req_lang.strip().lower() == "auto" else record.language_mode
        )
        chat_req = ChatRequest(
            message=payload.message,
            language=req_lang,
            language_mode="auto" if req_mode == "auto" else "manual",
            session_id=session_id,
        )

        try:
            if self._settings.AGENT_ENGINE_ENABLED:
                agent_res, raw_usage = await self._agent_service.run_agent(
                    AgentRunRequest(
                        message=payload.message,
                        session_id=session_id,
                        language=req_lang,
                        language_mode="auto" if req_mode == "auto" else "manual",
                    ),
                    client_key=client_key,
                    scope="public_demo",
                    trusted_session_id=session_id,
                    explicit_selection_mode="auto" if req_mode == "auto" else "manual",
                    bypass_enabled_gate=False,
                    raise_on_provider_error=True,
                )
                reply_text = agent_res.response
                reply_meta = agent_res.multilingual
                reply_model = self._settings.GEMINI_MODEL
                reply_latency = agent_res.latency_ms
                prompt_toks = int(raw_usage.get("prompt_tokens") or 0) if raw_usage else 0
                cand_toks = int(raw_usage.get("candidates_tokens") or 0) if raw_usage else 0
            else:
                chat_res = await anyio.to_thread.run_sync(
                    lambda: self._chat.chat(
                        chat_req,
                        client_key=client_key,
                        explicit_selection_mode="auto" if req_mode == "auto" else "manual",
                    )
                )
                reply_text = chat_res.response
                reply_meta = chat_res.multilingual
                reply_model = chat_res.model
                reply_latency = chat_res.latency_ms
                prompt_toks = chat_res.usage.prompt_tokens or 0 if chat_res.usage else 0
                cand_toks = chat_res.usage.candidates_tokens or 0 if chat_res.usage else 0
        finally:
            self._session_store.update_state(session_id, "idle")

        resolved_lang = (
            reply_meta.response_language if reply_meta is not None else record.language_preference
        )
        self._session_store.record_turn_usage(
            session_id,
            prompt_tokens=prompt_toks,
            candidates_tokens=cand_toks,
            transport_mode="text",
            language_preference=resolved_lang,
            language_mode=reply_meta.language_mode if reply_meta else None,
        )
        return DemoTextTurnResponse(
            session_id=session_id,
            response=reply_text,
            language=resolved_lang,
            model=reply_model,
            latency_ms=reply_latency,
            turn_count=record.turn_count,
            max_turns=record.max_turns,
            remaining_seconds=record.remaining_seconds(),
            multilingual=reply_meta,
        )

    async def handle_voice_turn(
        self,
        *,
        session_id: str,
        token: str,
        origin: str | None,
        raw_bytes: bytes,
        filename: str | None,
        content_type: str | None,
        language: str | None,
        request_id: str,
        client_key: str,
    ) -> DemoVoiceTurnResponse:
        if not self._settings.PUBLIC_VOICE_DEMO_ENABLED:
            raise PublicDemoDisabledError()
        record = self._session_store.verify_token_and_get_session(
            session_id=session_id,
            token=token,
            origin=(origin or "").strip().rstrip("/") if origin else None,
        )
        self._session_store.reserve_turn_slot(session_id)
        self._session_store.update_state(session_id, "processing")

        effective_lang = language or (
            "auto" if record.language_mode == "auto" else record.language_preference
        )
        resolve_provider_language_code(effective_lang)
        is_auto = effective_lang.strip().lower() == "auto"
        req_bcp47 = None if is_auto else normalize_to_app_bcp47(effective_lang, allow_auto=True)

        import time

        start = time.perf_counter()
        audio_available = False
        val_start = time.perf_counter()
        validated = await anyio.to_thread.run_sync(
            lambda: validate_audio_bytes(
                raw_bytes=raw_bytes,
                filename=filename,
                content_type=content_type,
                max_size_mb=self._settings.STT_MAX_AUDIO_SIZE_MB,
                max_duration_seconds=self._settings.DEMO_MAX_TURN_SECONDS,
            )
        )
        audio_validation_ms = max(1, round((time.perf_counter() - val_start) * 1000))

        try:
            stt_start = time.perf_counter()
            stt_res = await self._stt_service.transcribe_prevalidated(
                validated=validated,
                language=effective_lang,
                request_id=request_id,
                client_key=client_key,
                request_timestamps=False,
            )
            stt_ms = max(1, round((time.perf_counter() - stt_start) * 1000))

            llm_lang = (
                "auto"
                if is_auto
                else map_bcp47_to_llm_language(req_bcp47 if req_bcp47 else stt_res.language)
            )
            chat_req = ChatRequest(
                message=stt_res.transcript,
                language=llm_lang,
                language_mode="auto" if is_auto else "manual",
                session_id=session_id,
            )
            raw_stt_code = (
                APP_TO_ELEVENLABS_LANGUAGE.get(stt_res.language.lower(), stt_res.language)
                if stt_res.language != "unknown"
                else None
            )

            llm_start = time.perf_counter()
            if self._settings.AGENT_ENGINE_ENABLED:
                agent_res, raw_usage = await self._agent_service.run_agent(
                    AgentRunRequest(
                        message=stt_res.transcript,
                        session_id=session_id,
                        language=llm_lang,
                        language_mode="auto" if is_auto else "manual",
                    ),
                    client_key=client_key,
                    scope="public_demo",
                    trusted_session_id=session_id,
                    stt_detected_language=raw_stt_code,
                    stt_probability=stt_res.language_probability,
                    explicit_selection_mode="auto" if is_auto else "manual",
                    bypass_enabled_gate=False,
                    raise_on_provider_error=True,
                )
                voice_reply_text = agent_res.response
                voice_reply_meta = agent_res.multilingual
                voice_prompt_toks = int(raw_usage.get("prompt_tokens") or 0) if raw_usage else 0
                voice_cand_toks = int(raw_usage.get("candidates_tokens") or 0) if raw_usage else 0
            else:
                chat_res = await anyio.to_thread.run_sync(
                    lambda: self._chat.chat(
                        chat_req,
                        client_key=client_key,
                        stt_detected_language=raw_stt_code,
                        stt_probability=stt_res.language_probability,
                        explicit_selection_mode="auto" if is_auto else "manual",
                    )
                )
                voice_reply_text = chat_res.response
                voice_reply_meta = chat_res.multilingual
                voice_prompt_toks = chat_res.usage.prompt_tokens or 0 if chat_res.usage else 0
                voice_cand_toks = chat_res.usage.candidates_tokens or 0 if chat_res.usage else 0

            llm_ms = max(1, round((time.perf_counter() - llm_start) * 1000))
            resolved_bcp47 = (
                voice_reply_meta.response_language
                if voice_reply_meta is not None
                else stt_res.language
            )

            voice_router = VoiceRoutingService(
                settings=self._settings,
                language_registry=self._lang_registry,
                voice_registry=self._voice_registry,
            )
            route = voice_router.route_for_language(
                language_bcp47=resolved_bcp47,
                voice_profile=record.voice_profile,
                for_realtime=False,
            )

            audio_available = False
            audio_base64: str | None = None
            audio_mime_type: str | None = None
            tts_error_code: str | None = None
            tts_chars_used = 0
            text_norm_ms = 0
            norm_start = time.perf_counter()
            tts_start = time.perf_counter()

            try:
                speech_text = normalize_text_for_speech(
                    voice_reply_text,
                    max_length=self._settings.TTS_MAX_TEXT_LENGTH,
                )
                text_norm_ms = max(1, round((time.perf_counter() - norm_start) * 1000))
                tts_start = time.perf_counter()
                synth = await self._tts_service.synthesize_normalized(
                    speech_text=speech_text,
                    language=resolved_bcp47,
                    voice_profile=record.voice_profile,
                    client_key=client_key,
                    model_id=route.model_id,
                )
                audio_base64 = encode_audio_base64(synth.audio_bytes)
                audio_mime_type = synth.content_type
                audio_available = True
                tts_chars_used = synth.character_count
            except AppAPIError as tts_exc:
                if text_norm_ms == 0:
                    text_norm_ms = max(1, round((time.perf_counter() - norm_start) * 1000))
                tts_error_code = tts_exc.code
                logger.warning("Public demo turn-based TTS fallback (%s)", tts_exc.code)

            tts_ms = max(1, round((time.perf_counter() - tts_start) * 1000))
            total_ms = max(1, round((time.perf_counter() - start) * 1000))

            self._session_store.record_turn_usage(
                session_id,
                prompt_tokens=voice_prompt_toks,
                candidates_tokens=voice_cand_toks,
                tts_chars=tts_chars_used,
                audio_seconds=validated.duration_seconds,
                transport_mode="turn_based",
                language_preference=resolved_bcp47,
                language_mode=voice_reply_meta.language_mode if voice_reply_meta else None,
            )
            if audio_available:
                self._memory_manager.mark_audio_delivered(
                    session_id=session_id,
                    scope="public_demo",
                )

            multilingual_meta = voice_reply_meta
            if multilingual_meta is not None:
                multilingual_meta = multilingual_meta.model_copy(
                    update={
                        "voice_route_model": route.model_id,
                        "voice_limitation_note": route.limitation_note,
                    }
                )

            return DemoVoiceTurnResponse(
                session_id=session_id,
                transcript=stt_res.transcript,
                response=voice_reply_text,
                language=resolved_bcp47,
                audio_available=audio_available,
                audio_base64=audio_base64,
                audio_mime_type=audio_mime_type,
                tts_error_code=tts_error_code,
                turn_count=record.turn_count,
                max_turns=record.max_turns,
                remaining_seconds=record.remaining_seconds(),
                latency_ms=total_ms,
                latencies=VoicePipelineLatencies(
                    audio_validation_ms=audio_validation_ms,
                    stt_ms=stt_ms,
                    llm_ms=llm_ms,
                    text_normalization_ms=text_norm_ms,
                    tts_ms=tts_ms,
                    total_ms=total_ms,
                ),
                request_id=request_id,
                multilingual=multilingual_meta,
            )
        finally:
            if not record.closed:
                self._session_store.update_state(
                    session_id, "listening" if audio_available else "idle"
                )

    async def handle_websocket(
        self,
        *,
        websocket: WebSocket,
        session_id: str,
        token: str,
    ) -> None:
        """Authorize WS demo session & run isolated RealtimeSession cleanly."""
        origin = websocket.headers.get("origin")
        if not self.is_allowed_origin(origin):
            await websocket.close(code=1008, reason="Forbidden WebSocket origin")
            return

        if (
            not self._settings.PUBLIC_VOICE_DEMO_ENABLED
            or not self._settings.REALTIME_VOICE_ENABLED
        ):
            await websocket.close(code=4403, reason="Public realtime voice demo disabled")
            return

        try:
            record = self._session_store.verify_token_and_get_session(
                session_id=session_id,
                token=token,
                origin=(origin or "").strip().rstrip("/"),
            )
            self._session_store.reserve_turn_slot(session_id)
            self._session_store.acquire_ws_slot(session_id)
        except AppAPIError as exc:
            code = 4401 if exc.code in ("DEMO_UNAUTHORIZED", "DEMO_SESSION_EXPIRED") else 4429
            await websocket.close(code=code, reason=exc.code)
            return

        remaining_turns = max(1, record.max_turns - record.turn_count)
        remaining_secs = max(5, record.remaining_seconds())
        initial_lang = "auto" if record.language_mode == "auto" else record.language_preference

        def _on_turn(prompt_toks: int, cand_toks: int, tts_chars: int) -> None:
            self._session_store.record_turn_usage(
                session_id,
                prompt_tokens=prompt_toks,
                candidates_tokens=cand_toks,
                tts_chars=tts_chars,
                transport_mode="realtime",
            )

        await websocket.accept()
        try:
            await self._realtime_manager.handle_websocket(
                websocket=websocket,
                session_id=session_id,
                initial_language=initial_lang,
                initial_voice_profile=record.voice_profile,
                conversation_session_id=session_id,
                on_turn_recorded=_on_turn,
                on_state_change=lambda st: self._session_store.update_state(session_id, st),
                on_audio_seconds=lambda sec: self._session_store.add_streamed_audio_seconds(
                    session_id, sec
                ),
                max_session_seconds_override=remaining_secs,
                max_turns_override=remaining_turns,
            )
        finally:
            self._session_store.release_ws_slot(session_id)


def build_public_demo_service(
    settings: Settings | None = None,
    *,
    llm_provider: BaseLLMProvider | None = None,
    stt_provider: BaseSTTProvider | None = None,
    tts_provider: BaseTTSProvider | None = None,
    streaming_tts_client: BaseStreamingTTSClient | None = None,
    realtime_stt_factory=None,
) -> PublicVoiceDemoService:
    cfg = settings or get_settings()
    return PublicVoiceDemoService(
        settings=cfg,
        llm_provider=llm_provider
        or GeminiLLMProvider(
            api_key=cfg.GEMINI_API_KEY,
            model=cfg.GEMINI_MODEL,
            temperature=cfg.LLM_TEMPERATURE,
            max_output_tokens=cfg.LLM_MAX_OUTPUT_TOKENS,
            timeout_seconds=cfg.LLM_TIMEOUT_SECONDS,
            max_retries=cfg.LLM_MAX_RETRIES,
        ),
        stt_provider=stt_provider
        or ElevenLabsSTTProvider(
            api_key=cfg.ELEVENLABS_API_KEY,
            model=cfg.STT_MODEL,
            base_url=cfg.ELEVENLABS_BASE_URL,
            timeout_seconds=cfg.STT_TIMEOUT_SECONDS,
            max_retries=cfg.STT_MAX_RETRIES,
            enable_logging=cfg.STT_ENABLE_LOGGING,
        ),
        tts_provider=tts_provider
        or ElevenLabsTTSProvider(
            api_key=cfg.ELEVENLABS_API_KEY,
            base_url=cfg.ELEVENLABS_BASE_URL,
            timeout_seconds=cfg.TTS_TIMEOUT_SECONDS,
            max_retries=cfg.TTS_MAX_RETRIES,
            max_audio_bytes=cfg.TTS_MAX_AUDIO_RESPONSE_BYTES,
            enable_logging=cfg.TTS_ENABLE_LOGGING,
        ),
        streaming_tts_client=streaming_tts_client
        or ElevenLabsStreamingTTSClient(
            api_key=cfg.ELEVENLABS_API_KEY,
            base_url=cfg.ELEVENLABS_BASE_URL,
            timeout_seconds=cfg.TTS_TIMEOUT_SECONDS,
            max_audio_bytes=cfg.TTS_MAX_AUDIO_RESPONSE_BYTES,
            enable_logging=cfg.TTS_ENABLE_LOGGING,
        ),
        realtime_stt_factory=realtime_stt_factory,
    )


def get_public_demo_service(request: Request) -> PublicVoiceDemoService:
    svc = getattr(request.app.state, "demo_service", None)
    if isinstance(svc, PublicVoiceDemoService):
        return svc
    app_settings = getattr(request.app.state, "settings", None)
    created = build_public_demo_service(
        app_settings if isinstance(app_settings, Settings) else None
    )
    request.app.state.demo_service = created
    return created
