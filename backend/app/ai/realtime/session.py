"""Per-WebSocket realtime voice session coordinator managing audio, VAD, turns & cleanup."""

import asyncio
import contextlib
import logging
import time
from collections.abc import Callable
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from app.ai.language.base import LanguageMode
from app.ai.language.code_switching import resolve_stt_code_switch_params
from app.ai.language.language_mapper import BCP47_TO_ISO639_1, normalize_to_app_bcp47
from app.ai.llm.service import LogisticsChatService
from app.ai.realtime.audio_processor import (
    AudioBufferBackpressureError,
    InvalidRealtimeAudioFrameError,
    RealtimeAudioProcessor,
)
from app.ai.realtime.conversation_pipeline import RealtimeConversationPipeline
from app.ai.realtime.elevenlabs_realtime_stt import BaseRealtimeSTTClient
from app.ai.realtime.events import build_server_event, parse_client_event
from app.ai.realtime.turn_manager import TurnManager
from app.ai.realtime.usage_limiter import RealtimeUsageLimiter
from app.ai.realtime.voice_activity import RealtimeVADMonitor, is_empty_or_non_speech
from app.ai.speech.language_mapper import APP_TO_TTS_BCP47
from app.core.config import Settings
from app.core.exceptions import AppAPIError, UnsupportedLanguageError

logger = logging.getLogger("fleetvoice.api.realtime.session")


class RealtimeSession:
    """Manages bidirectional WebSocket lifecycle cleanly for a single connected client."""

    def __init__(
        self,
        *,
        session_id: str,
        websocket: WebSocket,
        settings: Settings,
        stt_client: BaseRealtimeSTTClient,
        chat_service: LogisticsChatService,
        pipeline: RealtimeConversationPipeline,
        usage_limiter: RealtimeUsageLimiter,
        initial_language: str = "en-IN",
        initial_voice_profile: str = "logistics_assistant",
        conversation_session_id: str | None = None,
        on_state_change: Callable[[str], None] | None = None,
        on_audio_seconds: Callable[[float], None] | None = None,
        max_session_seconds_override: int | None = None,
        max_turns_override: int | None = None,
    ) -> None:
        self._session_id = session_id
        self._ws = websocket
        self._settings = settings
        self._stt = stt_client
        self._chat = chat_service
        self._pipeline = pipeline
        self._limiter = usage_limiter
        self._on_state_change = on_state_change
        self._on_audio_seconds = on_audio_seconds
        self._max_session_seconds = (
            max_session_seconds_override
            if max_session_seconds_override is not None
            else settings.REALTIME_MAX_SESSION_SECONDS
        )
        self._max_turns = (
            max_turns_override if max_turns_override is not None else settings.REALTIME_MAX_TURNS
        )

        self._selection_mode: LanguageMode = (
            "auto" if (initial_language or "").strip().lower() == "auto" else "manual"
        )
        self._language = self._normalize_lang(initial_language)
        self._voice_profile = initial_voice_profile.strip() or "logistics_assistant"
        self._conversation_session_id = chat_service.memory_store.resolve_or_create_session(
            conversation_session_id
        )
        chat_service.language_context.init_or_get(
            self._conversation_session_id,
            initial_language=self._language,
            selection_mode=self._selection_mode,
        )

        self._seq = 0
        self._send_lock = asyncio.Lock()
        self._stop_event = asyncio.Event()
        self._reconnecting_stt = False
        self._pending_stt_reconnect = False
        self._session_started_at = time.monotonic()

        self._audio = RealtimeAudioProcessor(
            sample_rate=settings.REALTIME_SAMPLE_RATE,
            channels=settings.REALTIME_AUDIO_CHANNELS,
            max_buffer_bytes=settings.REALTIME_MAX_BUFFER_BYTES,
        )
        self._vad = RealtimeVADMonitor(
            silence_threshold_seconds=settings.VAD_SILENCE_THRESHOLD_SECONDS,
            max_turn_seconds=settings.REALTIME_MAX_TURN_SECONDS,
            idle_timeout_seconds=settings.REALTIME_IDLE_TIMEOUT_SECONDS,
            max_session_seconds=self._max_session_seconds,
        )
        self._turns = TurnManager()
        self._last_commit_trigger = "vad"

    @staticmethod
    def _normalize_lang(raw: str | None) -> str:
        if not raw or raw.strip().lower() == "auto":
            return "en-IN"
        return APP_TO_TTS_BCP47.get(raw.strip().lower(), "en-IN")

    def _notify_state(self, state: str) -> None:
        if self._on_state_change is not None:
            with contextlib.suppress(Exception):
                self._on_state_change(state)

    async def emit_json(
        self,
        event_type: str,
        turn_id: str | None = None,
        data: dict[str, Any] | None = None,
    ) -> None:
        if event_type == "session.state" and data and isinstance(data.get("state"), str):
            self._notify_state(str(data["state"]))
        async with self._send_lock:
            self._seq += 1
            payload = build_server_event(
                event_type,
                session_id=self._session_id,
                seq=self._seq,
                turn_id=turn_id,
                **(data or {}),
            )
            with contextlib.suppress(Exception):
                await self._ws.send_json(payload)

    async def emit_binary(self, frame: bytes) -> None:
        async with self._send_lock:
            with contextlib.suppress(Exception):
                await self._ws.send_bytes(frame)

    async def _emit_usage(self) -> None:
        snap = self._limiter.snapshot()
        await self.emit_json(
            "usage.updated",
            self._turns.current_turn_id,
            {
                "turns_used": self._turns.turns_completed,
                "max_turns": self._max_turns,
                "audio_seconds_used": snap["daily_audio_seconds_used"],
                "characters_used": snap["daily_characters_used"],
                "session_elapsed_seconds": max(
                    0, round(time.monotonic() - self._session_started_at)
                ),
            },
        )

    async def _audio_forward_loop(self) -> None:
        """Read validated PCM16 frames from bounded queue and send upstream to ElevenLabs."""
        while not self._stop_event.is_set():
            frame = await self._audio.get_next_frame()
            if self._turns.muted or self._turns.state in ("assistant_speaking", "processing"):
                continue
            await self._stt.send_audio_chunk(frame, commit=False)

    def _configure_stt_adapter(self) -> str | None:
        """Apply documented multilingual hints strictly to compatible realtime STT models."""
        primary_iso = (
            BCP47_TO_ISO639_1.get(self._language) if self._selection_mode == "manual" else None
        )
        multilang, sec_langs = resolve_stt_code_switch_params(
            stt_model=self._settings.REALTIME_STT_MODEL,
            code_switching_enabled=self._settings.CODE_SWITCHING_ENABLED,
            realtime_multilingual_mode=self._settings.REALTIME_MULTILINGUAL_MODE,
            is_realtime=True,
            selected_mode=self._selection_mode,
            primary_iso_code=primary_iso,
        )
        if hasattr(self._stt, "configure_multilingual"):
            self._stt.configure_multilingual(
                multilang_mode=multilang,
                secondary_languages=sec_langs,
            )
        return "auto" if self._selection_mode == "auto" else self._language

    async def _connect_stt(self) -> None:
        stt_lang = self._configure_stt_adapter()
        await self._stt.connect(
            language=stt_lang,
            model_id=self._settings.REALTIME_STT_MODEL,
            audio_format=self._settings.REALTIME_AUDIO_FORMAT,
            sample_rate=self._settings.REALTIME_SAMPLE_RATE,
            commit_strategy=self._settings.REALTIME_COMMIT_STRATEGY,
            vad_silence_threshold_seconds=self._settings.VAD_SILENCE_THRESHOLD_SECONDS,
        )

    async def _reconnect_stt_between_turns(self) -> None:
        """Cleanly cycle upstream STT when session language mode changes between active turns."""
        if self._turns.state not in ("listening", "user_speaking", "interrupted"):
            self._pending_stt_reconnect = True
            return
        self._pending_stt_reconnect = False
        self._reconnecting_stt = True
        try:
            await self._stt.close()
            await self._connect_stt()
        except Exception as exc:
            logger.warning("Failed reconnecting upstream STT (%s)", type(exc).__name__)
            await self.emit_json(
                "error",
                self._turns.current_turn_id,
                {
                    "code": "STT_RECONNECT_FAILED",
                    "message": "Could not apply upstream language update cleanly.",
                    "recoverable": True,
                },
            )
        finally:
            self._reconnecting_stt = False

    async def _stt_event_loop(self) -> None:
        """Consume ElevenLabs Realtime STT partial, committed, and error events."""
        while not self._stop_event.is_set():
            async for evt in self._stt.receive_events():
                if self._stop_event.is_set():
                    return

                if evt.kind == "session_started":
                    continue

                if evt.kind == "partial_transcript":
                    # Ignore partial transcripts while AI speaks or after session ends
                    if self._turns.state in ("assistant_speaking", "processing", "ended"):
                        continue
                    if is_empty_or_non_speech(evt.text):
                        continue
                    started_now = self._vad.on_partial_transcript(evt.text)
                    if started_now and self._turns.state == "listening":
                        self._turns.transition("user_speaking")
                        await self.emit_json(
                            "session.state",
                            self._turns.current_turn_id,
                            {"state": "user_speaking"},
                        )
                    partial_det = self._chat.language_detector.detect(
                        text=evt.text,
                        provider_language_code=evt.language_code,
                        provider_probability=evt.language_probability,
                        confirmed_preference=self._language,
                        selection_mode=self._selection_mode,
                        switch_confirmation_enabled=self._settings.LANGUAGE_SWITCH_CONFIRMATION,
                    )
                    lang = partial_det.detected_language or self._language
                    await self.emit_json(
                        "language.detected",
                        self._turns.current_turn_id,
                        {
                            "detected_language": partial_det.detected_language,
                            "confidence": partial_det.confidence,
                            "mixed_language_detected": partial_det.mixed_language_detected,
                            "source": partial_det.source,
                            "language_probability": partial_det.provider_probability,
                            "is_final": False,
                        },
                    )
                    await self.emit_json(
                        "transcript.partial",
                        self._turns.current_turn_id,
                        {"text": evt.text, "language": lang},
                    )

                elif evt.kind == "committed_transcript":
                    metrics = self._vad.on_committed()
                    self._vad.reset_for_next_turn()
                    cleaned = evt.text.strip()

                    if self._turns.turns_completed >= self._max_turns:
                        await self.emit_json(
                            "error",
                            self._turns.current_turn_id,
                            {
                                "code": "REALTIME_MAX_TURNS_EXCEEDED",
                                "message": (
                                    f"Reached maximum {self._max_turns} turns for this session."
                                ),
                                "recoverable": False,
                            },
                        )
                        self._stop_event.set()
                        return

                    if is_empty_or_non_speech(cleaned):
                        if self._turns.state == "user_speaking":
                            self._turns.transition("listening")
                            await self.emit_json(
                                "session.state",
                                self._turns.current_turn_id,
                                {"state": "listening", "reason": "empty_utterance"},
                            )
                        continue

                    if not self._turns.can_accept_commit(cleaned):
                        continue

                    detection = self._chat.language_detector.detect(
                        text=cleaned,
                        provider_language_code=evt.language_code,
                        provider_probability=evt.language_probability,
                        confirmed_preference=self._language,
                        selection_mode=self._selection_mode,
                        switch_confirmation_enabled=self._settings.LANGUAGE_SWITCH_CONFIRMATION,
                    )
                    prev_lang = self._language
                    decision = self._chat.language_context.resolve_turn(
                        self._conversation_session_id,
                        detection=detection,
                        explicit_mode=self._selection_mode,
                        explicit_language=(
                            self._language if self._selection_mode == "manual" else None
                        ),
                    )
                    self._language = decision.response_language
                    self._selection_mode = decision.selection_mode

                    await self.emit_json(
                        "language.detected",
                        self._turns.current_turn_id,
                        {
                            "detected_language": detection.detected_language,
                            "confidence": detection.confidence,
                            "mixed_language_detected": detection.mixed_language_detected,
                            "source": detection.source,
                            "language_probability": detection.provider_probability,
                            "is_final": True,
                        },
                    )
                    if decision.unsupported_requested_language is not None:
                        await self.emit_json(
                            "language.unsupported",
                            self._turns.current_turn_id,
                            {
                                "requested_language": decision.unsupported_requested_language,
                                "active_language": self._language,
                                "supported_languages": [
                                    d.app_code
                                    for d in self._chat.language_registry.list_languages()
                                ],
                                "reason": "requested_language_not_supported",
                            },
                        )
                    elif decision.confirmation_required:
                        await self.emit_json(
                            "language.confirmation_required",
                            self._turns.current_turn_id,
                            {
                                "detected_language": detection.detected_language,
                                "current_language": self._language,
                                "reason": "low_confidence_detection",
                                "suggested_languages": [
                                    d.app_code
                                    for d in self._chat.language_registry.list_languages()
                                ],
                            },
                        )
                    elif decision.switched:
                        await self.emit_json(
                            "language.changed",
                            self._turns.current_turn_id,
                            {
                                "previous_language": prev_lang,
                                "preferred_language": decision.preferred_response_language,
                                "response_language": decision.response_language,
                                "language_mode": decision.selection_mode,
                                "source": decision.language_source,
                                "preserved_context": True,
                            },
                        )

                    if self._turns.state in ("listening", "user_speaking", "interrupted"):
                        self._turns.transition("processing")

                    await self.emit_json(
                        "transcript.final",
                        self._turns.current_turn_id,
                        {
                            "text": cleaned,
                            "language": self._language,
                            "committed_by": self._last_commit_trigger,
                            "vad_delay_ms": metrics.end_of_speech_delay_ms(),
                            "stt_latency_ms": metrics.final_transcript_latency_ms(),
                        },
                    )
                    await self.emit_json(
                        "session.state",
                        self._turns.current_turn_id,
                        {"state": "processing"},
                    )
                    self._last_commit_trigger = "vad"

                    # Pause mic buffering cleanly while AI generates & speaks
                    self._audio.clear_pending()

                    turn_id, stream_seq = self._turns.reserve_generation()
                    gen_task = asyncio.create_task(
                        self._pipeline.execute_turn(
                            turn_id=turn_id,
                            audio_stream_id=stream_seq,
                            conversation_session_id=self._conversation_session_id,
                            transcript=cleaned,
                            language_bcp47=self._language,
                            voice_profile=self._voice_profile,
                            turn_manager=self._turns,
                            emit_json=self.emit_json,
                            emit_binary=self.emit_binary,
                            mixed_language_detected=detection.mixed_language_detected,
                            language_switch_requested=decision.switched,
                            language_source=decision.language_source,
                            unsupported_language_requested=(
                                decision.unsupported_requested_language
                            ),
                            confirmation_language=(
                                detection.detected_language
                                if decision.confirmation_required
                                else None
                            ),
                        )
                    )
                    self._turns.attach_generation_task(turn_id, gen_task)
                    await self._emit_usage()

                elif evt.kind == "error":
                    await self.emit_json(
                        "error",
                        self._turns.current_turn_id,
                        {
                            "code": evt.error_code or "STT_PROVIDER_ERROR",
                            "message": evt.error_message or "Upstream STT error.",
                            "recoverable": evt.error_code
                            not in ("STT_NOT_CONFIGURED", "STT_CREDITS_EXHAUSTED"),
                        },
                    )
                    if evt.error_code in ("STT_NOT_CONFIGURED", "STT_CREDITS_EXHAUSTED"):
                        self._stop_event.set()
                        return

                elif evt.kind == "closed":
                    if self._reconnecting_stt:
                        break
                    if not self._stop_event.is_set():
                        await self.emit_json(
                            "error",
                            self._turns.current_turn_id,
                            {
                                "code": "STT_DISCONNECTED",
                                "message": (
                                    "Real-time transcription stream closed cleanly. "
                                    "Please reconnect."
                                ),
                                "recoverable": True,
                            },
                        )
                        self._stop_event.set()
                    return

            if not self._reconnecting_stt:
                break
            await asyncio.sleep(0.02)

    async def _watchdog_loop(self) -> None:
        """Enforce session duration, max turn speaking cap, and idle silence timeout."""
        while not self._stop_event.is_set():
            await asyncio.sleep(0.5)
            if self._stop_event.is_set():
                break

            if self._pending_stt_reconnect and self._turns.state == "listening":
                await self._reconnect_stt_between_turns()

            signal = self._vad.evaluate_timeouts(is_speaking=(self._turns.state == "user_speaking"))
            if signal == "session_max_duration":
                await self.emit_json(
                    "error",
                    self._turns.current_turn_id,
                    {
                        "code": "REALTIME_SESSION_TIMEOUT",
                        "message": "Maximum real-time session duration reached.",
                        "recoverable": False,
                    },
                )
                self._stop_event.set()
                break
            if signal == "idle_timeout":
                await self.emit_json(
                    "error",
                    self._turns.current_turn_id,
                    {
                        "code": "REALTIME_IDLE_TIMEOUT",
                        "message": "No speech detected within idle window; ending session cleanly.",
                        "recoverable": True,
                    },
                )
                self._stop_event.set()
                break
            if signal == "max_turn_commit":
                self._last_commit_trigger = "max_turn"
                await self._stt.commit_turn()
                self._vad.reset_for_next_turn()

    async def _handle_client_event(self, raw_text: str) -> None:
        try:
            event = parse_client_event(raw_text)
        except ValueError as exc:
            await self.emit_json(
                "error",
                self._turns.current_turn_id,
                {"code": "INVALID_EVENT", "message": str(exc), "recoverable": True},
            )
            return

        if event.type == "ping":
            await self.emit_json("pong", None, {"ts": event.ts})
        elif event.type == "microphone.mute":
            self._turns.set_muted(event.muted)
            if event.muted:
                self._audio.clear_pending()
        elif event.type == "turn.commit":
            if self._turns.state in ("listening", "user_speaking"):
                self._last_commit_trigger = "manual"
                await self._stt.commit_turn()
        elif event.type == "assistant.interrupt":
            if self._turns.state in ("processing", "assistant_speaking"):
                cancelled_turn = await self._turns.interrupt_active_generation()
                self._turns.transition("interrupted")
                self._audio.clear_pending()
                await self.emit_json(
                    "assistant.interrupted",
                    cancelled_turn or self._turns.current_turn_id,
                    {"reason": "manual_user_interrupt"},
                )
                next_turn = self._turns.begin_listening_turn()
                await self.emit_json(
                    "session.state",
                    next_turn,
                    {"state": "listening", "reason": "interrupted"},
                )
        elif event.type == "language.select":
            try:
                target_lang = normalize_to_app_bcp47(event.language, allow_auto=False) or ""
            except UnsupportedLanguageError:
                target_lang = ""
            if not target_lang or not self._chat.language_registry.is_supported(target_lang):
                await self.emit_json(
                    "language.unsupported",
                    self._turns.current_turn_id,
                    {
                        "requested_language": event.language,
                        "active_language": self._language,
                        "supported_languages": [
                            d.app_code for d in self._chat.language_registry.list_languages()
                        ],
                        "reason": "unsupported_client_selection",
                    },
                )
                return

            prev_lang = self._language
            prev_mode = self._selection_mode
            self._language = target_lang
            self._selection_mode = "manual"
            self._chat.language_context.set_preference(
                self._conversation_session_id,
                preferred_language=target_lang,
                selection_mode="manual",
                source="manual_selection",
                reason="ws_language_select_event",
            )
            await self.emit_json(
                "language.changed",
                self._turns.current_turn_id,
                {
                    "previous_language": prev_lang,
                    "preferred_language": target_lang,
                    "response_language": target_lang,
                    "language_mode": "manual",
                    "source": "manual_selection",
                    "preserved_context": True,
                },
            )
            if prev_lang != target_lang or prev_mode != "manual":
                await self._reconnect_stt_between_turns()

        elif event.type == "language.auto_detect":
            prev_lang = self._language
            prev_mode = self._selection_mode
            self._selection_mode = "auto" if event.enabled else "manual"
            if event.preferred_language:
                try:
                    mapped = normalize_to_app_bcp47(event.preferred_language, allow_auto=False)
                    if mapped and self._chat.language_registry.is_supported(mapped):
                        self._language = mapped
                except UnsupportedLanguageError:
                    pass
            self._chat.language_context.set_preference(
                self._conversation_session_id,
                preferred_language=self._language,
                selection_mode=self._selection_mode,
                source="session_preference",
                reason="ws_language_auto_detect_toggle",
            )
            await self.emit_json(
                "language.changed",
                self._turns.current_turn_id,
                {
                    "previous_language": prev_lang,
                    "preferred_language": self._language,
                    "response_language": self._language,
                    "language_mode": self._selection_mode,
                    "source": "session_preference",
                    "preserved_context": True,
                },
            )
            if prev_mode != self._selection_mode:
                await self._reconnect_stt_between_turns()

        elif event.type in ("session.start", "session.configure"):
            if event.language:
                if event.language.strip().lower() == "auto":
                    self._selection_mode = "auto"
                else:
                    self._selection_mode = "manual"
                    self._language = self._normalize_lang(event.language)
            if event.voice_profile:
                self._voice_profile = event.voice_profile
            await self.emit_json(
                "session.state",
                self._turns.current_turn_id,
                {
                    "state": self._turns.state,
                    "language": self._language,
                    "language_mode": self._selection_mode,
                    "voice_profile": self._voice_profile,
                },
            )
        elif event.type == "session.reset":
            await self._turns.interrupt_active_generation()
            self._audio.clear_pending()
            self._chat.memory_store.reset_session(self._conversation_session_id)
            self._chat.language_context.reset_session(self._conversation_session_id)
            self._conversation_session_id = self._chat.memory_store.resolve_or_create_session(None)
            self._chat.language_context.init_or_get(
                self._conversation_session_id,
                initial_language=self._language,
                selection_mode=self._selection_mode,
            )
            self._turns.clear_dedup_cache()
            self._vad.reset_for_next_turn()
            next_turn = self._turns.begin_listening_turn()
            await self.emit_json(
                "session.state",
                next_turn,
                {"state": "listening", "reason": "session_reset"},
            )
        elif event.type == "session.end":
            self._stop_event.set()

    async def run(self) -> None:
        """Accept WebSocket lifecycle, connect ElevenLabs STT, and coordinate async loops."""
        self._turns.transition("connecting")
        try:
            await self._connect_stt()
        except Exception as exc:
            logger.warning("Failed connecting upstream realtime STT (%s)", type(exc).__name__)
            await self.emit_json(
                "error",
                None,
                {
                    "code": "STT_UNAVAILABLE",
                    "message": "Could not connect to ElevenLabs real-time STT service.",
                    "recoverable": True,
                },
            )
            return

        self._turns.transition("listening")
        await self.emit_json(
            "session.ready",
            self._turns.current_turn_id,
            {
                "state": "listening",
                "language": self._language,
                "language_mode": self._selection_mode,
                "voice_profile": self._voice_profile,
                "audio_format": self._settings.REALTIME_AUDIO_FORMAT,
                "tts_output_format": self._settings.REALTIME_TTS_OUTPUT_FORMAT,
                "stt_model": self._settings.REALTIME_STT_MODEL,
                "tts_model": self._settings.REALTIME_TTS_MODEL,
                "max_turns": self._max_turns,
                "max_session_seconds": self._max_session_seconds,
                "max_turn_seconds": self._settings.REALTIME_MAX_TURN_SECONDS,
                "silence_threshold_seconds": self._settings.VAD_SILENCE_THRESHOLD_SECONDS,
            },
        )

        forward_task = asyncio.create_task(self._audio_forward_loop())
        stt_task = asyncio.create_task(self._stt_event_loop())
        watchdog_task = asyncio.create_task(self._watchdog_loop())

        try:
            while not self._stop_event.is_set():
                try:
                    msg = await asyncio.wait_for(self._ws.receive(), timeout=1.0)
                except TimeoutError:
                    continue

                if msg.get("type") == "websocket.disconnect":
                    break

                if msg.get("bytes") is not None:
                    frame = msg["bytes"]
                    if self._turns.muted or self._turns.state in (
                        "assistant_speaking",
                        "processing",
                    ):
                        continue
                    try:
                        stats = self._audio.enqueue_frame(frame)
                        self._limiter.reserve_streamed_audio(stats.duration_seconds)
                        if self._on_audio_seconds is not None:
                            self._on_audio_seconds(stats.duration_seconds)
                        self._vad.on_user_audio_received()
                    except InvalidRealtimeAudioFrameError as exc:
                        await self.emit_json(
                            "error",
                            self._turns.current_turn_id,
                            {"code": "INVALID_AUDIO", "message": str(exc), "recoverable": True},
                        )
                    except (AudioBufferBackpressureError, AppAPIError) as exc:
                        code = exc.code if isinstance(exc, AppAPIError) else "AUDIO_BACKPRESSURE"
                        await self.emit_json(
                            "error",
                            self._turns.current_turn_id,
                            {"code": code, "message": str(exc), "recoverable": False},
                        )
                        self._stop_event.set()
                        break

                elif msg.get("text") is not None:
                    await self._handle_client_event(msg["text"])

        except WebSocketDisconnect:
            logger.info("Client disconnected realtime session %s", self._session_id)
        finally:
            self._stop_event.set()
            await self._turns.interrupt_active_generation()
            for task in (forward_task, stt_task, watchdog_task):
                if not task.done():
                    task.cancel()
            await asyncio.gather(forward_task, stt_task, watchdog_task, return_exceptions=True)
            self._audio.close()
            await self._stt.close()
            if self._turns.state != "ended":
                with contextlib.suppress(ValueError):
                    self._turns.transition("ended")
            await self.emit_json("session.state", None, {"state": "ended"})
            self._limiter.release_session_slot(self._session_id)
            with contextlib.suppress(Exception):
                await self._ws.close()
