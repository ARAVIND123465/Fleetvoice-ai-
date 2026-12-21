"""Complete Audio -> STT -> Gemini LLM -> Speech Normalizer -> TTS pipeline coordinator."""

import logging
import time

import anyio
from fastapi import Request

from app.ai.agents.service import AgentOrchestrationService
from app.ai.language.voice_router import VoiceRoutingService
from app.ai.llm.service import LogisticsChatService, build_chat_service
from app.ai.speech.audio_response import encode_audio_base64
from app.ai.speech.audio_validator import validate_audio_bytes
from app.ai.speech.language_mapper import (
    APP_TO_ELEVENLABS_LANGUAGE,
    map_bcp47_to_llm_language,
    normalize_to_app_bcp47,
    resolve_provider_language_code,
)
from app.ai.speech.service import (
    SpeechToTextService,
    TextToSpeechService,
    get_speech_service,
    get_tts_service,
)
from app.ai.speech.text_normalizer import normalize_text_for_speech
from app.core.config import Settings, get_settings
from app.core.exceptions import AppAPIError
from app.schemas.agent import AgentRunRequest, AgentSanitizedVoiceMetadata
from app.schemas.chat import ChatRequest
from app.schemas.speech import VoiceConversationResponse, VoicePipelineLatencies

logger = logging.getLogger("fleetvoice.api.speech.pipeline")


class PartialPipelineLLMError(AppAPIError):
    """Exception carrying validated STT transcript safely when downstream Gemini fails."""

    def __init__(
        self,
        *,
        upstream: AppAPIError,
        transcript: str,
        language: str,
    ) -> None:
        super().__init__(
            status_code=upstream.status_code,
            code=upstream.code,
            message=upstream.message,
            details=[{"transcript": transcript, "language": language}],
        )
        self.transcript = transcript
        self.language = language


class VoiceConversationPipeline:
    """Orchestrates Audio -> ElevenLabs STT -> Gemini -> Normalization -> ElevenLabs TTS."""

    def __init__(
        self,
        *,
        settings: Settings,
        stt_service: SpeechToTextService,
        chat_service: LogisticsChatService,
        tts_service: TextToSpeechService,
        agent_service: AgentOrchestrationService | None = None,
    ) -> None:
        self._settings = settings
        self._stt_service = stt_service
        self._chat_service = chat_service
        self._tts_service = tts_service
        self._agent_service = agent_service

    async def converse(
        self,
        *,
        raw_bytes: bytes,
        filename: str | None,
        content_type: str | None,
        language: str | None,
        session_id: str | None,
        voice_profile: str | None,
        request_id: str,
        client_key: str,
    ) -> VoiceConversationResponse:
        """Execute full voice turn with strict stage failures & graceful TTS-only fallback."""
        pipeline_start = time.perf_counter()

        # Validate language hint before inspecting audio so invalid tags fail fast
        resolve_provider_language_code(language)
        is_auto_mode = language is None or language.strip().lower() in ("", "auto")
        req_bcp47 = None if is_auto_mode else normalize_to_app_bcp47(language, allow_auto=True)

        # 1. Audio validation
        val_start = time.perf_counter()
        validated = await anyio.to_thread.run_sync(
            lambda: validate_audio_bytes(
                raw_bytes=raw_bytes,
                filename=filename,
                content_type=content_type,
                max_size_mb=self._settings.STT_MAX_AUDIO_SIZE_MB,
                max_duration_seconds=self._settings.STT_MAX_AUDIO_DURATION_SECONDS,
            )
        )
        audio_validation_ms = max(1, round((time.perf_counter() - val_start) * 1000))

        # 2. Speech-to-Text (fails cleanly before Gemini or TTS are called)
        stt_start = time.perf_counter()
        stt_res = await self._stt_service.transcribe_prevalidated(
            validated=validated,
            language=language,
            request_id=request_id,
            client_key=client_key,
            request_timestamps=False,
        )
        stt_ms = max(1, round((time.perf_counter() - stt_start) * 1000))

        # 3. Map verified STT / preference state into multilingual Gemini request
        llm_language = (
            "auto"
            if is_auto_mode
            else map_bcp47_to_llm_language(req_bcp47 if req_bcp47 is not None else stt_res.language)
        )
        chat_payload = ChatRequest(
            message=stt_res.transcript,
            language=llm_language,
            language_mode="auto" if is_auto_mode else "manual",
            session_id=session_id,
        )
        raw_stt_code = (
            APP_TO_ELEVENLABS_LANGUAGE.get(stt_res.language.lower(), stt_res.language)
            if stt_res.language != "unknown"
            else None
        )

        # 4. Agentic LangGraph orchestration when enabled (single Gemini reply) or direct Gemini
        llm_start = time.perf_counter()
        agent_meta: AgentSanitizedVoiceMetadata | None = None
        try:
            if self._settings.AGENT_ENGINE_ENABLED and self._agent_service is not None:
                agent_res, _ = await self._agent_service.run_agent(
                    AgentRunRequest(
                        message=stt_res.transcript,
                        session_id=session_id,
                        language=llm_language,
                        language_mode="auto" if is_auto_mode else "manual",
                    ),
                    client_key=client_key,
                    scope="internal",
                    stt_detected_language=raw_stt_code,
                    stt_probability=stt_res.language_probability,
                    explicit_selection_mode="auto" if is_auto_mode else "manual",
                    bypass_enabled_gate=False,
                    raise_on_provider_error=True,
                )
                reply_session_id = agent_res.session_id
                reply_text = agent_res.response
                multilingual_base = agent_res.multilingual
                agent_meta = AgentSanitizedVoiceMetadata(
                    run_id=agent_res.run_id,
                    intent=agent_res.intent,
                    workflow=agent_res.workflow,
                    workflow_status=agent_res.workflow_status,
                    missing_information=agent_res.missing_information,
                    sanitized_proposed_actions=agent_res.sanitized_proposed_actions,
                    approval_required=agent_res.approval_required,
                    approval_status=agent_res.approval_status,
                    safety_status=agent_res.safety_status,
                )
            else:
                chat_res = await anyio.to_thread.run_sync(
                    lambda: self._chat_service.chat(
                        chat_payload,
                        client_key=client_key,
                        stt_detected_language=raw_stt_code,
                        stt_probability=stt_res.language_probability,
                        explicit_selection_mode="auto" if is_auto_mode else "manual",
                    )
                )
                reply_session_id = chat_res.session_id
                reply_text = chat_res.response
                multilingual_base = chat_res.multilingual
        except AppAPIError as exc:
            raise PartialPipelineLLMError(
                upstream=exc,
                transcript=stt_res.transcript,
                language=stt_res.language,
            ) from exc
        llm_ms = max(1, round((time.perf_counter() - llm_start) * 1000))

        resolved_response_bcp47 = (
            multilingual_base.response_language
            if multilingual_base is not None
            else stt_res.language
        )

        # 5 & 6. Route language-compatible TTS model -> Normalize -> Synthesize
        voice_router = VoiceRoutingService(
            settings=self._settings,
            language_registry=self._chat_service.language_registry,
            voice_registry=self._tts_service.voice_registry,
        )
        route = voice_router.route_for_language(
            language_bcp47=resolved_response_bcp47,
            voice_profile=voice_profile,
            for_realtime=False,
        )

        norm_start = time.perf_counter()
        audio_available = False
        audio_base64: str | None = None
        audio_mime_type: str | None = None
        tts_error_code: str | None = None
        tts_provider: str | None = None
        resolved_profile: str | None = voice_profile
        text_normalization_ms = 0

        tts_start = time.perf_counter()
        try:
            speech_ready_text = normalize_text_for_speech(
                reply_text,
                max_length=self._settings.TTS_MAX_TEXT_LENGTH,
            )
            text_normalization_ms = max(1, round((time.perf_counter() - norm_start) * 1000))
            tts_start = time.perf_counter()

            synth = await self._tts_service.synthesize_normalized(
                speech_text=speech_ready_text,
                language=resolved_response_bcp47,
                voice_profile=voice_profile,
                client_key=client_key,
                model_id=route.model_id,
            )
            audio_base64 = encode_audio_base64(synth.audio_bytes)
            audio_mime_type = synth.content_type
            audio_available = True
            tts_provider = synth.provider
            resolved_profile = synth.profile_id
            if self._agent_service is not None and agent_meta is not None:
                self._agent_service.memory_manager.mark_audio_delivered(
                    session_id=reply_session_id,
                    scope="internal",
                    turn_id=agent_meta.run_id,
                )
        except AppAPIError as tts_exc:
            if text_normalization_ms == 0:
                text_normalization_ms = max(1, round((time.perf_counter() - norm_start) * 1000))
            tts_error_code = tts_exc.code
            logger.warning(
                "Voice pipeline degraded to text-only after TTS error (%s)",
                tts_exc.code,
            )
        tts_ms = max(1, round((time.perf_counter() - tts_start) * 1000))
        total_ms = max(1, round((time.perf_counter() - pipeline_start) * 1000))

        multilingual_meta = multilingual_base
        if multilingual_meta is not None:
            multilingual_meta = multilingual_meta.model_copy(
                update={
                    "voice_route_model": route.model_id,
                    "voice_limitation_note": route.limitation_note,
                }
            )

        latencies = VoicePipelineLatencies(
            audio_validation_ms=audio_validation_ms,
            stt_ms=stt_ms,
            llm_ms=llm_ms,
            text_normalization_ms=text_normalization_ms,
            tts_ms=tts_ms,
            total_ms=total_ms,
        )

        return VoiceConversationResponse(
            session_id=reply_session_id,
            transcript=stt_res.transcript,
            response=reply_text,
            language=resolved_response_bcp47,
            audio_available=audio_available,
            audio_base64=audio_base64,
            audio_mime_type=audio_mime_type,
            tts_error_code=tts_error_code,
            stt_provider=stt_res.provider,
            llm_provider=("langgraph+gemini" if agent_meta is not None else "gemini"),
            tts_provider=tts_provider,
            voice_profile=resolved_profile,
            latency_ms=total_ms,
            latencies=latencies,
            request_id=request_id,
            duration_seconds=stt_res.duration_seconds,
            language_probability=stt_res.language_probability,
            multilingual=multilingual_meta,
            agent=agent_meta,
        )


def get_voice_pipeline(request: Request) -> VoiceConversationPipeline:
    """FastAPI dependency assembling VoiceConversationPipeline from app-scoped services."""
    existing = getattr(request.app.state, "voice_pipeline", None)
    if isinstance(existing, VoiceConversationPipeline):
        return existing

    app_settings = getattr(request.app.state, "settings", None)
    cfg = app_settings if isinstance(app_settings, Settings) else get_settings()
    stt_service = get_speech_service(request)
    chat_service = getattr(request.app.state, "chat_service", None)
    resolved_chat = (
        chat_service if isinstance(chat_service, LogisticsChatService) else build_chat_service(cfg)
    )
    tts_service = get_tts_service(request)
    agent_service = getattr(request.app.state, "agent_service", None)

    pipeline = VoiceConversationPipeline(
        settings=cfg,
        stt_service=stt_service,
        chat_service=resolved_chat,
        tts_service=tts_service,
        agent_service=agent_service
        if isinstance(agent_service, AgentOrchestrationService)
        else None,
    )
    request.app.state.voice_pipeline = pipeline
    return pipeline
