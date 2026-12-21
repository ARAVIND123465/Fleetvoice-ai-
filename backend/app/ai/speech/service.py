"""Speech-to-Text and Text-to-Speech services coordinating validation, guards & ElevenLabs."""

import logging
import math
import threading
import time
from collections import deque
from dataclasses import dataclass
from datetime import UTC, datetime

import anyio
from fastapi import Request

from app.ai.language.code_switching import analyze_code_switching, resolve_stt_code_switch_params
from app.ai.llm.service import LogisticsChatService, build_chat_service
from app.ai.speech.audio_response import validate_generated_audio
from app.ai.speech.audio_validator import ValidatedAudioFile, validate_audio_bytes
from app.ai.speech.base import BaseSTTProvider, BaseTTSProvider
from app.ai.speech.elevenlabs_stt import ElevenLabsSTTProvider
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.ai.speech.language_mapper import (
    APP_TO_ELEVENLABS_LANGUAGE,
    map_bcp47_to_llm_language,
    normalize_detected_language,
    normalize_to_app_bcp47,
    resolve_provider_language_code,
    resolve_tts_language_for_model,
)
from app.ai.speech.text_normalizer import normalize_text_for_speech
from app.ai.speech.voice_registry import ResolvedVoiceProfile, VoiceProfileRegistry
from app.core.config import Settings, get_settings
from app.core.exceptions import (
    STTRateLimitError,
    STTUsageBudgetExceededError,
    TTSDailyBudgetExceededError,
    TTSRateLimitError,
)
from app.schemas.chat import ChatRequest
from app.schemas.language import MultilingualMetadata
from app.schemas.speech import (
    SpeechChatResponse,
    TranscriptionResponse,
    VoiceProfileSummary,
    VoicesListResponse,
    WordTimingSchema,
)

logger = logging.getLogger("fleetvoice.api.speech")


class _BaseSlidingAndConcurrencyGuard:
    """Shared thread-safe concurrency cap and per-client sliding-window throttle.

    NOTE: All counters live purely in single-process Python memory, reset on restart,
    and are NOT a substitute for distributed rate limiting or authoritative database billing.
    """

    def __init__(
        self,
        *,
        max_concurrent_requests: int,
        rate_limit_requests: int,
        rate_limit_window_seconds: int,
    ) -> None:
        self._max_concurrent = max_concurrent_requests
        self._active_count = 0
        self._rate_limit_requests = rate_limit_requests
        self._rate_window = rate_limit_window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def _reserve_window_and_slot_locked(
        self,
        *,
        client_key: str,
        rate_error: Exception,
        concurrency_error: Exception,
    ) -> None:
        now = time.monotonic()
        cutoff = now - self._rate_window
        bucket = self._hits.setdefault(client_key, deque())
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self._rate_limit_requests:
            raise rate_error
        if self._active_count >= self._max_concurrent:
            raise concurrency_error
        bucket.append(now)
        self._active_count += 1

    def release_concurrency(self) -> None:
        """Release active concurrency slot after upstream call finishes."""
        with self._lock:
            self._active_count = max(0, self._active_count - 1)


class SpeechUsageGuard(_BaseSlidingAndConcurrencyGuard):
    """In-memory free-tier STT safeguard enforcing rate, concurrency, and seconds budget."""

    def __init__(
        self,
        *,
        max_concurrent_requests: int = 2,
        rate_limit_requests: int = 15,
        rate_limit_window_seconds: int = 60,
        estimated_seconds_budget: int = 3600,
    ) -> None:
        super().__init__(
            max_concurrent_requests=max_concurrent_requests,
            rate_limit_requests=rate_limit_requests,
            rate_limit_window_seconds=rate_limit_window_seconds,
        )
        self._estimated_seconds_budget = estimated_seconds_budget
        self._estimated_seconds_used = 0

    def check_rate_and_reserve_budget(self, *, client_key: str, duration_seconds: float) -> int:
        """Enforce rate limit, concurrency cap, and free-tier estimated seconds budget."""
        estimated_billable_secs = max(1, math.ceil(duration_seconds))
        with self._lock:
            if (
                self._estimated_seconds_used + estimated_billable_secs
                > self._estimated_seconds_budget
            ):
                raise STTUsageBudgetExceededError()
            self._reserve_window_and_slot_locked(
                client_key=client_key,
                rate_error=STTRateLimitError(),
                concurrency_error=STTRateLimitError(
                    "Maximum concurrent Speech-to-Text requests reached. Please retry briefly."
                ),
            )
            self._estimated_seconds_used += estimated_billable_secs
            return estimated_billable_secs

    @property
    def estimated_seconds_used(self) -> int:
        """Approximate cumulative audio seconds sent to STT since process start."""
        with self._lock:
            return self._estimated_seconds_used


class TTSUsageGuard(_BaseSlidingAndConcurrencyGuard):
    """In-memory TTS safeguard enforcing concurrency, rate limit, and daily character budget."""

    def __init__(
        self,
        *,
        max_concurrent_requests: int = 2,
        rate_limit_requests: int = 15,
        rate_limit_window_seconds: int = 60,
        daily_character_budget: int = 2000,
    ) -> None:
        super().__init__(
            max_concurrent_requests=max_concurrent_requests,
            rate_limit_requests=rate_limit_requests,
            rate_limit_window_seconds=rate_limit_window_seconds,
        )
        self._daily_character_budget = daily_character_budget
        self._budget_date = datetime.now(UTC).date()
        self._estimated_characters_used = 0

    def _rollover_date_locked(self) -> None:
        today = datetime.now(UTC).date()
        if today != self._budget_date:
            self._budget_date = today
            self._estimated_characters_used = 0

    def check_rate_and_reserve_characters(self, *, client_key: str, char_count: int) -> int:
        """Reserve character budget & concurrency slot before calling ElevenLabs TTS."""
        reserved_chars = max(1, char_count)
        with self._lock:
            self._rollover_date_locked()
            if self._estimated_characters_used + reserved_chars > self._daily_character_budget:
                raise TTSDailyBudgetExceededError()
            self._reserve_window_and_slot_locked(
                client_key=client_key,
                rate_error=TTSRateLimitError(),
                concurrency_error=TTSRateLimitError(
                    "Maximum concurrent Text-to-Speech requests reached. Please retry briefly."
                ),
            )
            self._estimated_characters_used += reserved_chars
            return reserved_chars

    @property
    def estimated_characters_used(self) -> int:
        """Approximate daily characters reserved locally in process memory."""
        with self._lock:
            self._rollover_date_locked()
            return self._estimated_characters_used


class SpeechToTextService:
    """Orchestrates validated audio ingestion, ElevenLabs STT, and optional Gemini routing."""

    def __init__(
        self,
        *,
        settings: Settings,
        stt_provider: BaseSTTProvider,
        usage_guard: SpeechUsageGuard,
        chat_service: LogisticsChatService,
    ) -> None:
        self._settings = settings
        self._stt = stt_provider
        self._guard = usage_guard
        self._chat = chat_service

    async def transcribe_prevalidated(
        self,
        *,
        validated: ValidatedAudioFile,
        language: str | None,
        request_id: str,
        client_key: str,
        request_timestamps: bool = False,
    ) -> TranscriptionResponse:
        """Run ElevenLabs STT over already-validated audio bytes without double validation."""
        provider_lang = resolve_provider_language_code(language)
        selected_mode = "auto" if provider_lang is None else "manual"
        _, sec_codes = resolve_stt_code_switch_params(
            stt_model=self._settings.STT_MODEL,
            code_switching_enabled=self._settings.CODE_SWITCHING_ENABLED,
            realtime_multilingual_mode=self._settings.REALTIME_MULTILINGUAL_MODE,
            is_realtime=False,
            selected_mode=selected_mode,
            primary_iso_code=provider_lang,
        )

        self._guard.check_rate_and_reserve_budget(
            client_key=client_key,
            duration_seconds=validated.duration_seconds,
        )
        try:
            if isinstance(self._stt, ElevenLabsSTTProvider) and sec_codes:
                result = await self._stt.transcribe(
                    audio_bytes=validated.payload,
                    filename=validated.safe_filename,
                    content_type=validated.content_type,
                    language_code=provider_lang,
                    request_timestamps=request_timestamps,
                    secondary_language_codes=sec_codes,
                )
            else:
                result = await self._stt.transcribe(
                    audio_bytes=validated.payload,
                    filename=validated.safe_filename,
                    content_type=validated.content_type,
                    language_code=provider_lang,
                    request_timestamps=request_timestamps,
                )
        finally:
            self._guard.release_concurrency()

        normalized_lang = normalize_detected_language(
            result.detected_language_code,
            requested_language=language,
        )
        code_switch_info = analyze_code_switching(result.transcript)

        # Log metadata only — never write uploaded audio or full transcripts to logs
        logger.info(
            "STT completed (format=%s, duration_s=%s, lang=%s, latency_ms=%s)",
            validated.format_name,
            validated.duration_seconds,
            normalized_lang,
            result.latency_ms,
        )

        words = (
            [
                WordTimingSchema(
                    text=w.text,
                    start_seconds=w.start_seconds,
                    end_seconds=w.end_seconds,
                )
                for w in result.words
            ]
            if request_timestamps and result.words
            else None
        )

        return TranscriptionResponse(
            transcript=result.transcript,
            language=normalized_lang,
            provider=result.provider,
            model=result.model,
            latency_ms=result.latency_ms,
            request_id=request_id,
            duration_seconds=validated.duration_seconds,
            language_probability=result.language_probability,
            words=words,
            multilingual=MultilingualMetadata(
                detected_language=(normalized_lang if normalized_lang != "unknown" else None),
                preferred_language=(
                    normalized_lang
                    if normalized_lang in ("en-IN", "ta-IN", "hi-IN", "kn-IN")
                    else self._chat.language_registry.default_language
                ),
                response_language=(
                    normalized_lang
                    if normalized_lang in ("en-IN", "ta-IN", "hi-IN", "kn-IN")
                    else self._chat.language_registry.default_language
                ),
                language_source=(
                    "manual_selection"
                    if selected_mode == "manual"
                    else ("stt_detected" if result.detected_language_code else "default_fallback")
                ),
                language_mode=selected_mode,
                language_switch_requested=False,
                language_confirmation_required=(
                    result.language_probability is not None and result.language_probability < 0.65
                ),
                mixed_language_detected=code_switch_info.mixed_language_detected,
                detected_language_probability=result.language_probability,
                preserved_identifiers=[],
                unsupported_language_requested=(
                    normalized_lang
                    if normalized_lang not in ("en-IN", "ta-IN", "hi-IN", "kn-IN", "unknown")
                    else None
                ),
            ),
        )

    async def transcribe_audio(
        self,
        *,
        raw_bytes: bytes,
        filename: str | None,
        content_type: str | None,
        language: str | None,
        request_id: str,
        client_key: str,
        request_timestamps: bool = False,
    ) -> TranscriptionResponse:
        """Validate audio, call ElevenLabs asynchronously, and normalize transcript metadata."""
        resolve_provider_language_code(language)

        validated = await anyio.to_thread.run_sync(
            lambda: validate_audio_bytes(
                raw_bytes=raw_bytes,
                filename=filename,
                content_type=content_type,
                max_size_mb=self._settings.STT_MAX_AUDIO_SIZE_MB,
                max_duration_seconds=self._settings.STT_MAX_AUDIO_DURATION_SECONDS,
            )
        )
        return await self.transcribe_prevalidated(
            validated=validated,
            language=language,
            request_id=request_id,
            client_key=client_key,
            request_timestamps=request_timestamps,
        )

    async def speech_to_chat(
        self,
        *,
        raw_bytes: bytes,
        filename: str | None,
        content_type: str | None,
        language: str | None,
        session_id: str | None,
        request_id: str,
        client_key: str,
    ) -> SpeechChatResponse:
        """Transcribe voice upload via ElevenLabs then route text to Gemini logistics engine."""
        start = time.perf_counter()

        stt_res = await self.transcribe_audio(
            raw_bytes=raw_bytes,
            filename=filename,
            content_type=content_type,
            language=language,
            request_id=request_id,
            client_key=client_key,
            request_timestamps=False,
        )

        is_auto_mode = language is None or language.strip().lower() in ("", "auto")
        req_bcp47 = None if is_auto_mode else normalize_to_app_bcp47(language, allow_auto=True)
        code_switch_info = analyze_code_switching(stt_res.transcript)
        if (
            stt_res.language != "unknown"
            and stt_res.language not in ("en-IN", "ta-IN", "hi-IN", "kn-IN")
            and code_switch_info.dominant_language not in ("ta-IN", "hi-IN", "kn-IN")
        ):
            map_bcp47_to_llm_language(stt_res.language)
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

        chat_res = await anyio.to_thread.run_sync(
            lambda: self._chat.chat(
                chat_payload,
                client_key=client_key,
                stt_detected_language=raw_stt_code,
                stt_probability=stt_res.language_probability,
                explicit_selection_mode="auto" if is_auto_mode else "manual",
            )
        )
        total_latency_ms = max(1, round((time.perf_counter() - start) * 1000))
        resolved_bcp47 = (
            chat_res.multilingual.response_language
            if chat_res.multilingual is not None
            else stt_res.language
        )

        return SpeechChatResponse(
            session_id=chat_res.session_id,
            transcript=stt_res.transcript,
            response=chat_res.response,
            language=resolved_bcp47,
            stt_provider=stt_res.provider,
            llm_provider="gemini",
            latency_ms=total_latency_ms,
            request_id=request_id,
            duration_seconds=stt_res.duration_seconds,
            language_probability=stt_res.language_probability,
            multilingual=chat_res.multilingual,
        )


@dataclass(frozen=True)
class SynthesizedAudioPayload:
    """Internal result produced by TextToSpeechService for endpoint serialization."""

    audio_bytes: bytes
    content_type: str
    output_format: str
    provider: str
    model: str
    profile_id: str
    language: str
    character_count: int
    estimated_credits: float
    latency_ms: int
    size_bytes: int


class TextToSpeechService:
    """Coordinates normalization, voice registry, free-tier budgets, and ElevenLabs TTS."""

    def __init__(
        self,
        *,
        settings: Settings,
        tts_provider: BaseTTSProvider,
        usage_guard: TTSUsageGuard,
        voice_registry: VoiceProfileRegistry,
    ) -> None:
        self._settings = settings
        self._tts = tts_provider
        self._guard = usage_guard
        self._registry = voice_registry

    @property
    def voice_registry(self) -> VoiceProfileRegistry:
        """Expose VoiceProfileRegistry cleanly for multilingual routing checks."""
        return self._registry

    async def list_voices(self, *, refresh: bool = False) -> VoicesListResponse:
        """Return public-safe voice profiles using TTL-cached account voice availability."""
        await self._registry.refresh_availability_if_needed(self._tts, force=refresh)
        profiles = self._registry.list_profiles()
        return VoicesListResponse(
            provider=self._tts.provider_name,
            model=self._settings.TTS_MODEL,
            voices=[
                VoiceProfileSummary(
                    profile_id=p.profile_id,
                    display_name=p.display_name,
                    description=p.description,
                    supported_languages=p.supported_languages,
                    availability=p.availability,
                )
                for p in profiles
            ],
        )

    async def synthesize_speech(
        self,
        *,
        raw_text: str,
        language: str,
        voice_profile: str | None,
        client_key: str,
    ) -> SynthesizedAudioPayload:
        """Normalize text, validate voice & model language support, and synthesize audio."""
        speech_text = normalize_text_for_speech(
            raw_text,
            max_length=self._settings.TTS_MAX_TEXT_LENGTH,
        )
        return await self.synthesize_normalized(
            speech_text=speech_text,
            language=language,
            voice_profile=voice_profile,
            client_key=client_key,
        )

    async def synthesize_normalized(
        self,
        *,
        speech_text: str,
        language: str,
        voice_profile: str | None,
        client_key: str,
        model_id: str | None = None,
    ) -> SynthesizedAudioPayload:
        """Synthesize already-normalized text while enforcing budgets, validation & latency."""
        target_model = (model_id or self._settings.TTS_MODEL).strip()
        canonical_bcp47, iso_lang = resolve_tts_language_for_model(
            language,
            target_model,
        )
        resolved_profile: ResolvedVoiceProfile = self._registry.resolve_for_synthesis(
            profile_id=voice_profile,
            language_bcp47=canonical_bcp47,
            model_id=target_model,
        )

        self._guard.check_rate_and_reserve_characters(
            client_key=client_key,
            char_count=len(speech_text),
        )
        try:
            result = await self._tts.synthesize(
                text=speech_text,
                voice_id=resolved_profile.provider_voice_id,
                model_id=target_model,
                output_format=self._settings.TTS_OUTPUT_FORMAT,
                language_code=iso_lang,
            )
        finally:
            self._guard.release_concurrency()

        validated_output = await anyio.to_thread.run_sync(
            lambda: validate_generated_audio(
                result.audio_bytes,
                output_format=result.output_format,
                content_type=result.content_type,
                max_bytes=self._settings.TTS_MAX_AUDIO_RESPONSE_BYTES,
            )
        )

        # Log non-sensitive metrics only — never log text or audio bytes
        logger.info(
            "TTS completed (profile=%s, lang=%s, format=%s, chars=%s, est_credits=%s, ms=%s)",
            resolved_profile.profile_id,
            canonical_bcp47,
            validated_output.output_format,
            result.character_count,
            result.estimated_credits,
            result.latency_ms,
        )

        return SynthesizedAudioPayload(
            audio_bytes=validated_output.audio_bytes,
            content_type=validated_output.content_type,
            output_format=validated_output.output_format,
            provider=result.provider,
            model=result.model,
            profile_id=resolved_profile.profile_id,
            language=canonical_bcp47,
            character_count=result.character_count,
            estimated_credits=result.estimated_credits,
            latency_ms=result.latency_ms,
            size_bytes=validated_output.size_bytes,
        )


def build_speech_service(
    settings: Settings | None = None,
    *,
    stt_provider: BaseSTTProvider | None = None,
    usage_guard: SpeechUsageGuard | None = None,
    chat_service: LogisticsChatService | None = None,
) -> SpeechToTextService:
    """Construct application-scoped SpeechToTextService with clean dependencies."""
    cfg = settings or get_settings()
    resolved_stt = stt_provider or ElevenLabsSTTProvider(
        api_key=cfg.ELEVENLABS_API_KEY,
        model=cfg.STT_MODEL,
        base_url=cfg.ELEVENLABS_BASE_URL,
        timeout_seconds=cfg.STT_TIMEOUT_SECONDS,
        max_retries=cfg.STT_MAX_RETRIES,
        enable_logging=cfg.STT_ENABLE_LOGGING,
    )
    resolved_guard = usage_guard or SpeechUsageGuard(
        max_concurrent_requests=cfg.STT_MAX_CONCURRENT_REQUESTS,
        rate_limit_requests=cfg.STT_RATE_LIMIT_REQUESTS,
        rate_limit_window_seconds=cfg.STT_RATE_LIMIT_WINDOW_SECONDS,
        estimated_seconds_budget=cfg.STT_MONTHLY_ESTIMATED_SECONDS_BUDGET,
    )
    resolved_chat = chat_service or build_chat_service(cfg)
    return SpeechToTextService(
        settings=cfg,
        stt_provider=resolved_stt,
        usage_guard=resolved_guard,
        chat_service=resolved_chat,
    )


def build_tts_service(
    settings: Settings | None = None,
    *,
    tts_provider: BaseTTSProvider | None = None,
    usage_guard: TTSUsageGuard | None = None,
    voice_registry: VoiceProfileRegistry | None = None,
) -> TextToSpeechService:
    """Construct application-scoped TextToSpeechService with clean dependencies."""
    cfg = settings or get_settings()
    resolved_tts = tts_provider or ElevenLabsTTSProvider(
        api_key=cfg.ELEVENLABS_API_KEY,
        base_url=cfg.ELEVENLABS_BASE_URL,
        timeout_seconds=cfg.TTS_TIMEOUT_SECONDS,
        max_retries=cfg.TTS_MAX_RETRIES,
        max_audio_bytes=cfg.TTS_MAX_AUDIO_RESPONSE_BYTES,
        enable_logging=cfg.TTS_ENABLE_LOGGING,
    )
    resolved_guard = usage_guard or TTSUsageGuard(
        max_concurrent_requests=cfg.TTS_MAX_CONCURRENT_REQUESTS,
        rate_limit_requests=cfg.TTS_RATE_LIMIT_REQUESTS,
        rate_limit_window_seconds=cfg.TTS_RATE_LIMIT_WINDOW_SECONDS,
        daily_character_budget=cfg.TTS_DAILY_CHARACTER_BUDGET,
    )
    resolved_registry = voice_registry or VoiceProfileRegistry(
        settings=cfg,
        ttl_seconds=cfg.TTS_VOICE_CACHE_TTL_SECONDS,
    )
    return TextToSpeechService(
        settings=cfg,
        tts_provider=resolved_tts,
        usage_guard=resolved_guard,
        voice_registry=resolved_registry,
    )


def get_speech_service(request: Request) -> SpeechToTextService:
    """FastAPI dependency returning application-scoped SpeechToTextService."""
    service = getattr(request.app.state, "speech_service", None)
    if isinstance(service, SpeechToTextService):
        return service
    chat_svc = getattr(request.app.state, "chat_service", None)
    app_settings = getattr(request.app.state, "settings", None)
    created = build_speech_service(
        settings=app_settings if isinstance(app_settings, Settings) else None,
        chat_service=chat_svc if isinstance(chat_svc, LogisticsChatService) else None,
    )
    request.app.state.speech_service = created
    return created


def get_tts_service(request: Request) -> TextToSpeechService:
    """FastAPI dependency returning application-scoped TextToSpeechService."""
    service = getattr(request.app.state, "tts_service", None)
    if isinstance(service, TextToSpeechService):
        return service
    app_settings = getattr(request.app.state, "settings", None)
    created = build_tts_service(
        settings=app_settings if isinstance(app_settings, Settings) else None,
    )
    request.app.state.tts_service = created
    return created
