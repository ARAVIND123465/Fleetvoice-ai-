"""Streamed Gemini LLM + Speech Normalizer + Streaming ElevenLabs TTS turn pipeline."""

import asyncio
import logging
import time
from collections.abc import Awaitable, Callable
from typing import Any, Literal

from app.ai.agents.service import AgentOrchestrationService
from app.ai.language.base import LanguageSource
from app.ai.language.response_validator import sanitize_spoken_reply_text
from app.ai.language.voice_router import VoiceRoutingService
from app.ai.llm.base import LLMMessage, LLMUsageMetrics
from app.ai.llm.service import LogisticsChatService
from app.ai.realtime.events import pack_audio_frame
from app.ai.realtime.streaming_tts import BaseStreamingTTSClient
from app.ai.realtime.turn_manager import TurnManager
from app.ai.realtime.usage_limiter import RealtimeUsageLimiter
from app.ai.speech.base import BaseTTSProvider
from app.ai.speech.elevenlabs_tts import resolve_output_mime_type
from app.ai.speech.language_mapper import (
    map_bcp47_to_llm_language,
    resolve_tts_language_for_model,
)
from app.ai.speech.text_normalizer import normalize_text_for_speech
from app.ai.speech.voice_registry import VoiceProfileRegistry
from app.core.config import Settings
from app.core.exceptions import AppAPIError
from app.schemas.agent import AgentRunRequest, AgentSanitizedVoiceMetadata

logger = logging.getLogger("fleetvoice.api.realtime.pipeline")

EmitJsonFn = Callable[[str, str | None, dict[str, Any]], Awaitable[None]]
EmitBytesFn = Callable[[bytes], Awaitable[None]]


class RealtimeConversationPipeline:
    """Executes one interruptible turn: Gemini streaming -> Normalize -> Streaming TTS."""

    def __init__(
        self,
        *,
        settings: Settings,
        chat_service: LogisticsChatService,
        streaming_tts: BaseStreamingTTSClient,
        voice_registry: VoiceProfileRegistry,
        usage_limiter: RealtimeUsageLimiter,
        batch_tts: BaseTTSProvider | None = None,
        agent_service: AgentOrchestrationService | None = None,
        agent_scope: Literal["internal", "public_demo"] = "internal",
        on_turn_recorded: Callable[[int, int, int], None] | None = None,
    ) -> None:
        self._settings = settings
        self._chat_service = chat_service
        self._tts = streaming_tts
        self._batch_tts = batch_tts
        self._voices = voice_registry
        self._limiter = usage_limiter
        self._agent_service = agent_service
        self._agent_scope = agent_scope
        self._on_turn_recorded = on_turn_recorded

    async def execute_turn(
        self,
        *,
        turn_id: str,
        audio_stream_id: int,
        conversation_session_id: str,
        transcript: str,
        language_bcp47: str,
        voice_profile: str,
        turn_manager: TurnManager,
        emit_json: EmitJsonFn,
        emit_binary: EmitBytesFn,
        mixed_language_detected: bool = False,
        language_switch_requested: bool = False,
        language_source: LanguageSource = "session_preference",
        unsupported_language_requested: str | None = None,
        confirmation_language: str | None = None,
    ) -> None:
        """Stream Gemini reply, update text memory, and stream ElevenLabs TTS chunks."""
        map_bcp47_to_llm_language(language_bcp47)
        memory = self._chat_service.memory_store
        provider = self._chat_service.provider
        lang_registry = self._chat_service.language_registry

        # Retrieve text history strictly for this isolated session
        turns = memory.get_history(conversation_session_id)
        history = [
            LLMMessage(role="model" if t.role == "model" else "user", content=t.content)
            for t in turns
        ]
        system_prompt = self._chat_service.prompt_builder(
            response_language_bcp47=language_bcp47,
            mixed_language_detected=mixed_language_detected,
            language_switch_requested=language_switch_requested,
            user_text=transcript,
            unsupported_language_requested=unsupported_language_requested,
            confirmation_language=confirmation_language,
        )

        llm_start = time.perf_counter()
        first_token_ms: int | None = None
        full_reply_parts: list[str] = []
        usage_metrics: LLMUsageMetrics | None = None
        max_chars = self._settings.TTS_MAX_TEXT_LENGTH
        was_cancelled = False
        agent_payload: dict[str, Any] | None = None
        already_persisted_by_agent = False
        mem_mgr = (
            self._agent_service.memory_manager
            if self._agent_service is not None
            else getattr(self._chat_service, "_memory_manager", None)
        )
        spoken_reply = ""

        try:
            if self._settings.AGENT_ENGINE_ENABLED and self._agent_service is not None:
                req_mode = "auto" if language_source == "stt_auto_detected" else "manual"
                agent_res, raw_agent_usage = await self._agent_service.run_agent(
                    AgentRunRequest(
                        message=transcript,
                        session_id=conversation_session_id,
                        language=language_bcp47,
                        language_mode=req_mode,
                    ),
                    client_key=conversation_session_id,
                    scope=self._agent_scope,
                    trusted_session_id=conversation_session_id,
                    stt_detected_language=language_bcp47,
                    explicit_selection_mode=req_mode,
                    bypass_enabled_gate=False,
                    raise_on_provider_error=True,
                )
                if not turn_manager.is_generation_current(turn_id, audio_stream_id):
                    was_cancelled = True
                    return

                spoken_reply = agent_res.response[:max_chars]
                llm_total_ms = agent_res.latency_ms
                first_token_ms = llm_total_ms
                full_reply_parts.append(spoken_reply)
                already_persisted_by_agent = True
                if raw_agent_usage:
                    usage_metrics = LLMUsageMetrics(
                        prompt_tokens=raw_agent_usage.get("prompt_tokens"),
                        candidates_tokens=raw_agent_usage.get("candidates_tokens"),
                        total_tokens=raw_agent_usage.get("total_tokens"),
                    )
                if self._agent_scope == "internal":
                    agent_payload = AgentSanitizedVoiceMetadata(
                        run_id=agent_res.run_id,
                        intent=agent_res.intent,
                        workflow=agent_res.workflow,
                        workflow_status=agent_res.workflow_status,
                        missing_information=agent_res.missing_information,
                        sanitized_proposed_actions=agent_res.sanitized_proposed_actions,
                        approval_required=agent_res.approval_required,
                        approval_status=agent_res.approval_status,
                        safety_status=agent_res.safety_status,
                    ).model_dump()
                await emit_json("assistant.text.delta", turn_id, {"delta": spoken_reply})
            else:
                async for chunk in provider.stream_reply(
                    system_instruction=system_prompt,
                    user_message=transcript,
                    history=history,
                ):
                    if not turn_manager.is_generation_current(turn_id, audio_stream_id):
                        was_cancelled = True
                        return

                    if chunk.text_delta:
                        if first_token_ms is None:
                            first_token_ms = max(1, round((time.perf_counter() - llm_start) * 1000))
                        # Bound maximum streamed response length safely for voice synthesis
                        current_len = sum(len(p) for p in full_reply_parts)
                        if current_len < max_chars:
                            slice_delta = chunk.text_delta[: max_chars - current_len]
                            full_reply_parts.append(slice_delta)
                            await emit_json("assistant.text.delta", turn_id, {"delta": slice_delta})

                    if chunk.usage is not None:
                        usage_metrics = chunk.usage

                llm_total_ms = max(1, round((time.perf_counter() - llm_start) * 1000))
                full_reply = "".join(full_reply_parts).strip()
                supported_codes = {defn.app_code for defn in lang_registry.list_languages()}
                validated_decision = sanitize_spoken_reply_text(
                    full_reply,
                    expected_response_language=language_bcp47,
                    preferred_language=language_bcp47,
                    detected_language=language_bcp47,
                    language_source=language_source,
                    language_switch_requested=language_switch_requested,
                    mixed_language_detected=mixed_language_detected,
                    supported_codes=supported_codes,
                )
                spoken_reply = validated_decision.response_text

            await emit_json(
                "assistant.text.final",
                turn_id,
                {
                    "text": spoken_reply,
                    "language": language_bcp47,
                    "cancelled": False,
                    "llm_first_token_ms": first_token_ms or llm_total_ms,
                    "llm_total_ms": llm_total_ms,
                    "agent": agent_payload,
                    "usage": (
                        {
                            "prompt_tokens": usage_metrics.prompt_tokens,
                            "candidates_tokens": usage_metrics.candidates_tokens,
                            "total_tokens": usage_metrics.total_tokens,
                        }
                        if usage_metrics
                        else None
                    ),
                },
            )

            # Route language-compatible TTS model before opening outbound audio stream
            voice_router = VoiceRoutingService(
                settings=self._settings,
                language_registry=lang_registry,
                voice_registry=self._voices,
            )
            route = voice_router.route_for_language(
                language_bcp47=language_bcp47,
                voice_profile=voice_profile,
                for_realtime=True,
            )

            use_batch_fallback = (
                not route.streaming_supported
                and route.batch_fallback_recommended
                and self._batch_tts is not None
            )
            audio_output_format = (
                self._settings.TTS_OUTPUT_FORMAT if use_batch_fallback else route.output_format
            )

            # Transition cleanly to assistant_speaking before starting audio
            turn_manager.transition("assistant_speaking")
            await emit_json(
                "audio.start",
                turn_id,
                {
                    "audio_stream_id": audio_stream_id,
                    "mime_type": resolve_output_mime_type(audio_output_format),
                    "output_format": audio_output_format,
                    "sample_rate": self._settings.REALTIME_SAMPLE_RATE,
                    "channels": self._settings.REALTIME_AUDIO_CHANNELS,
                    "voice_profile": voice_profile,
                    "provider": self._tts.provider_name,
                    "tts_model": route.model_id,
                },
            )

            tts_start = time.perf_counter()
            tts_first_byte_ms: int | None = None
            chunk_count = 0
            byte_count = 0
            tts_chars_used = 0

            try:
                speech_text = normalize_text_for_speech(spoken_reply, max_length=max_chars)
                _, iso_tts_lang = resolve_tts_language_for_model(
                    language_bcp47,
                    route.model_id,
                )
                profile = self._voices.resolve_for_synthesis(
                    profile_id=voice_profile,
                    language_bcp47=language_bcp47,
                    model_id=route.model_id,
                )
                self._limiter.reserve_tts_characters(len(speech_text))
                tts_chars_used = len(speech_text)

                if use_batch_fallback and self._batch_tts is not None:
                    batch_res = await self._batch_tts.synthesize(
                        text=speech_text,
                        voice_id=profile.provider_voice_id,
                        model_id=route.model_id,
                        output_format=audio_output_format,
                        language_code=iso_tts_lang,
                    )
                    tts_first_byte_ms = batch_res.latency_ms
                    if not turn_manager.is_generation_current(turn_id, audio_stream_id):
                        was_cancelled = True
                        return
                    framed = pack_audio_frame(
                        audio_stream_id=audio_stream_id,
                        chunk_seq=0,
                        audio_bytes=batch_res.audio_bytes,
                    )
                    await emit_binary(framed)
                    chunk_count = 1
                    byte_count = len(batch_res.audio_bytes)
                else:
                    async for tts_chunk in self._tts.stream_speech(
                        text=speech_text,
                        voice_id=profile.provider_voice_id,
                        model_id=route.model_id,
                        output_format=audio_output_format,
                        language_code=iso_tts_lang,
                    ):
                        if not turn_manager.is_generation_current(turn_id, audio_stream_id):
                            was_cancelled = True
                            return

                        if tts_first_byte_ms is None:
                            tts_first_byte_ms = tts_chunk.elapsed_ms

                        framed = pack_audio_frame(
                            audio_stream_id=audio_stream_id,
                            chunk_seq=tts_chunk.chunk_seq,
                            audio_bytes=tts_chunk.audio_bytes,
                        )
                        await emit_binary(framed)
                        chunk_count += 1
                        byte_count += len(tts_chunk.audio_bytes)

                tts_total_ms = max(1, round((time.perf_counter() - tts_start) * 1000))
                await emit_json(
                    "audio.end",
                    turn_id,
                    {
                        "audio_stream_id": audio_stream_id,
                        "chunk_count": chunk_count,
                        "byte_count": byte_count,
                        "tts_first_byte_ms": tts_first_byte_ms,
                        "tts_total_ms": tts_total_ms,
                        "cancelled": False,
                    },
                )
                if not already_persisted_by_agent:
                    memory.append_turn(
                        conversation_session_id,
                        transcript,
                        spoken_reply,
                        language=language_bcp47,
                        turn_id=turn_id,
                        delivery_status="delivered_audio",
                    )
                elif mem_mgr is not None:
                    mem_mgr.mark_audio_delivered(
                        session_id=conversation_session_id,
                        scope=self._agent_scope,
                        turn_id=turn_id,
                    )
                turn_manager.mark_turn_committed_text(transcript)
                if self._on_turn_recorded is not None:
                    self._on_turn_recorded(
                        usage_metrics.prompt_tokens or 0 if usage_metrics else 0,
                        usage_metrics.candidates_tokens or 0 if usage_metrics else 0,
                        tts_chars_used,
                    )

            except asyncio.CancelledError:
                was_cancelled = True
                # Mark interrupted delivery state so future turns know audio was cut short
                partial_spoken = "".join(full_reply_parts).strip() or spoken_reply
                if already_persisted_by_agent and mem_mgr is not None:
                    mem_mgr.mark_delivery_interrupted(
                        session_id=conversation_session_id,
                        scope=self._agent_scope,
                        turn_id=turn_id,
                        partial_text=partial_spoken,
                    )
                elif partial_spoken:
                    memory.append_turn(
                        conversation_session_id,
                        transcript,
                        f"{partial_spoken} [interrupted before full audio playback]",
                        language=language_bcp47,
                        turn_id=turn_id,
                        delivery_status="partial_interrupted",
                    )
                if self._on_turn_recorded is not None:
                    self._on_turn_recorded(
                        usage_metrics.prompt_tokens or 0 if usage_metrics else 0,
                        usage_metrics.candidates_tokens or 0 if usage_metrics else 0,
                        tts_chars_used,
                    )
                raise
            except AppAPIError as tts_exc:
                # Partial TTS failure: keep text response in memory & tell client cleanly
                if not already_persisted_by_agent:
                    memory.append_turn(conversation_session_id, transcript, spoken_reply)
                turn_manager.mark_turn_committed_text(transcript)
                if self._on_turn_recorded is not None:
                    self._on_turn_recorded(
                        usage_metrics.prompt_tokens or 0 if usage_metrics else 0,
                        usage_metrics.candidates_tokens or 0 if usage_metrics else 0,
                        tts_chars_used,
                    )
                await emit_json(
                    "audio.end",
                    turn_id,
                    {
                        "audio_stream_id": audio_stream_id,
                        "chunk_count": chunk_count,
                        "byte_count": byte_count,
                        "tts_first_byte_ms": tts_first_byte_ms,
                        "tts_total_ms": max(1, round((time.perf_counter() - tts_start) * 1000)),
                        "cancelled": False,
                        "tts_error_code": tts_exc.code,
                    },
                )
                await emit_json(
                    "error",
                    turn_id,
                    {
                        "code": tts_exc.code,
                        "message": tts_exc.message,
                        "recoverable": True,
                    },
                )

        except asyncio.CancelledError:
            was_cancelled = True
            partial_before_tts = "".join(full_reply_parts).strip()
            if partial_before_tts and turn_manager.state != "assistant_speaking":
                memory.append_turn(
                    conversation_session_id,
                    transcript,
                    f"{partial_before_tts} [generation interrupted]",
                )
            raise
        except AppAPIError as llm_exc:
            await emit_json(
                "error",
                turn_id,
                {
                    "code": llm_exc.code,
                    "message": llm_exc.message,
                    "recoverable": True,
                },
            )
        except Exception as exc:
            logger.warning("Realtime turn pipeline failure (%s)", type(exc).__name__)
            await emit_json(
                "error",
                turn_id,
                {
                    "code": "REALTIME_PIPELINE_ERROR",
                    "message": "Assistant turn failed unexpectedly.",
                    "recoverable": True,
                },
            )
        finally:
            turn_manager.complete_generation(turn_id)
            if not was_cancelled and turn_manager.state not in ("ended", "error", "interrupted"):
                next_turn = turn_manager.begin_listening_turn()
                await emit_json(
                    "session.state",
                    next_turn,
                    {"state": "listening", "reason": "turn_completed"},
                )
