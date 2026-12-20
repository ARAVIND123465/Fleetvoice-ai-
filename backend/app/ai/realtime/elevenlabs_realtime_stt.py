"""Async ElevenLabs Realtime Speech-to-Text WebSocket client adapter."""

import asyncio
import base64
import contextlib
import json
import logging
from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Any, Literal
from urllib.parse import urlencode

import websockets

from app.ai.prompts.logistics_prompt import redact_sensitive_text
from app.ai.speech.language_mapper import APP_TO_TTS_BCP47, BCP47_TO_ISO639_1
from app.core.exceptions import UnsupportedLanguageError

logger = logging.getLogger("fleetvoice.api.realtime.stt")

RealtimeSTTEventKind = Literal[
    "session_started",
    "partial_transcript",
    "committed_transcript",
    "error",
    "closed",
]


@dataclass(frozen=True)
class RealtimeSTTEvent:
    """Normalized internal STT streaming event strictly decoupled from ElevenLabs JSON."""

    kind: RealtimeSTTEventKind
    text: str = ""
    language_code: str | None = None
    language_probability: float | None = None
    provider_session_id: str | None = None
    error_code: str | None = None
    error_message: str | None = None


def resolve_realtime_stt_language_code(requested: str | None) -> str | None:
    """Map application language hint to ISO-639-1 for realtime STT, or None for auto."""
    if requested is None:
        return None
    cleaned = requested.strip()
    if not cleaned or cleaned.lower() == "auto":
        return None
    canonical = APP_TO_TTS_BCP47.get(cleaned.lower())
    if canonical is None or canonical not in BCP47_TO_ISO639_1:
        raise UnsupportedLanguageError(cleaned)
    return BCP47_TO_ISO639_1[canonical]


class BaseRealtimeSTTClient(ABC):
    """Abstract streaming STT adapter enabling interchangeable providers and unit tests."""

    provider_name: str = "elevenlabs"

    @abstractmethod
    async def connect(
        self,
        *,
        language: str | None,
        model_id: str,
        audio_format: str,
        sample_rate: int,
        commit_strategy: Literal["vad", "manual"],
        vad_silence_threshold_seconds: float,
    ) -> None:
        """Open upstream real-time Speech-to-Text WebSocket stream."""

    @abstractmethod
    async def send_audio_chunk(self, pcm_bytes: bytes, *, commit: bool = False) -> None:
        """Transmit raw audio bytes (encoded safely) onto active provider WebSocket."""

    @abstractmethod
    async def commit_turn(self) -> None:
        """Explicitly signal utterance finalization when manual commit or timeout fires."""

    @abstractmethod
    async def receive_events(self) -> AsyncIterator[RealtimeSTTEvent]:
        """Yield normalized partial, committed, and error events until disconnect."""
        if False:  # pragma: no cover
            yield RealtimeSTTEvent(kind="closed")

    @abstractmethod
    async def close(self) -> None:
        """Close provider WebSocket cleanly."""


class ElevenLabsRealtimeSTTClient(BaseRealtimeSTTClient):
    """Connects to wss://api.elevenlabs.io/v1/speech-to-text/realtime via xi-api-key."""

    provider_name = "elevenlabs"

    def __init__(
        self,
        *,
        api_key: str,
        base_ws_url: str = "wss://api.elevenlabs.io/v1/speech-to-text/realtime",
        open_timeout_seconds: float = 10.0,
    ) -> None:
        self._api_key = api_key.strip()
        self._base_ws_url = base_ws_url.rstrip("/")
        self._open_timeout = open_timeout_seconds
        self._ws: Any | None = None
        self._sample_rate: int = 16000
        self._send_lock = asyncio.Lock()
        self._multilang_mode: bool = False
        self._secondary_languages: list[str] | None = None

    def configure_multilingual(
        self,
        *,
        multilang_mode: bool = False,
        secondary_languages: list[str] | None = None,
    ) -> None:
        """Configure documented Scribe v3 Live multilingual parameters safely prior to connect."""
        self._multilang_mode = multilang_mode
        self._secondary_languages = list(secondary_languages) if secondary_languages else None

    async def connect(
        self,
        *,
        language: str | None,
        model_id: str,
        audio_format: str,
        sample_rate: int,
        commit_strategy: Literal["vad", "manual"],
        vad_silence_threshold_seconds: float,
    ) -> None:
        if not self._api_key:
            raise ValueError("ELEVENLABS_API_KEY is not configured.")

        self._sample_rate = sample_rate
        iso_lang = resolve_realtime_stt_language_code(language)
        normalized_model = model_id.strip()

        query_params: list[tuple[str, str]] = [
            ("model_id", normalized_model),
            ("audio_format", audio_format.strip()),
            ("commit_strategy", commit_strategy),
        ]
        if commit_strategy == "vad":
            query_params.append(
                ("vad_silence_threshold_secs", f"{vad_silence_threshold_seconds:.2f}")
            )
        if iso_lang is not None:
            query_params.append(("language_code", iso_lang))

        # Strictly guard documented Scribe v3 Live parameters against unsupported models
        if normalized_model == "scribe_v3_live":
            if self._multilang_mode:
                query_params.append(("multilang_mode", "true"))
            if self._secondary_languages:
                for sec in self._secondary_languages:
                    if sec and sec != iso_lang:
                        query_params.append(("secondary_languages", sec))

        url = f"{self._base_ws_url}?{urlencode(query_params)}"
        self._ws = await websockets.connect(
            url,
            additional_headers={"xi-api-key": self._api_key},
            open_timeout=self._open_timeout,
            close_timeout=5.0,
        )

    async def send_audio_chunk(self, pcm_bytes: bytes, *, commit: bool = False) -> None:
        ws = self._ws
        if ws is None:
            return
        payload = {
            "message_type": "input_audio_chunk",
            "audio_base_64": base64.b64encode(pcm_bytes).decode("ascii"),
            "commit": commit,
            "sample_rate": self._sample_rate,
        }
        async with self._send_lock:
            if self._ws is not None:
                await ws.send(json.dumps(payload))

    async def commit_turn(self) -> None:
        ws = self._ws
        if ws is None:
            return
        payload = {
            "message_type": "input_audio_chunk",
            "audio_base_64": "",
            "commit": True,
            "sample_rate": self._sample_rate,
        }
        async with self._send_lock:
            if self._ws is not None:
                await ws.send(json.dumps(payload))

    @staticmethod
    def normalize_provider_message(raw_msg: str | bytes) -> RealtimeSTTEvent | None:
        """Convert raw ElevenLabs WebSocket JSON into internal normalized domain events."""
        if isinstance(raw_msg, bytes):
            raw_text = raw_msg.decode("utf-8", errors="ignore")
        else:
            raw_text = raw_msg
        try:
            data = json.loads(raw_text)
        except json.JSONDecodeError:
            return None
        if not isinstance(data, dict):
            return None

        msg_type = str(data.get("message_type") or "").strip().lower()
        if msg_type == "session_started":
            return RealtimeSTTEvent(
                kind="session_started",
                provider_session_id=str(data.get("session_id") or "") or None,
            )
        if msg_type == "partial_transcript":
            raw_prob = data.get("language_probability")
            return RealtimeSTTEvent(
                kind="partial_transcript",
                text=str(data.get("text") or ""),
                language_code=(str(data["language_code"]) if data.get("language_code") else None),
                language_probability=float(raw_prob) if isinstance(raw_prob, int | float) else None,
            )
        if msg_type in ("committed_transcript", "committed_transcript_with_timestamps"):
            raw_prob = data.get("language_probability")
            return RealtimeSTTEvent(
                kind="committed_transcript",
                text=str(data.get("text") or ""),
                language_code=(str(data["language_code"]) if data.get("language_code") else None),
                language_probability=float(raw_prob) if isinstance(raw_prob, int | float) else None,
            )

        if "error" in msg_type or msg_type in (
            "quota_exceeded",
            "rate_limit_exceeded",
            "auth_error",
        ):
            safe_msg = redact_sensitive_text(
                str(data.get("message") or data.get("error") or "Provider realtime STT error.")
            )[:180]
            code_map = {
                "auth_error": "STT_NOT_CONFIGURED",
                "quota_exceeded": "STT_CREDITS_EXHAUSTED",
                "rate_limit_exceeded": "STT_RATE_LIMIT_EXCEEDED",
            }
            return RealtimeSTTEvent(
                kind="error",
                error_code=code_map.get(msg_type, "STT_PROVIDER_ERROR"),
                error_message=safe_msg,
            )
        return None

    async def receive_events(self) -> AsyncIterator[RealtimeSTTEvent]:
        ws = self._ws
        if ws is None:
            return
        try:
            async for raw_msg in ws:
                evt = self.normalize_provider_message(raw_msg)
                if evt is not None:
                    yield evt
        except asyncio.CancelledError:
            raise
        except websockets.exceptions.ConnectionClosed as exc:
            logger.info("ElevenLabs realtime STT WebSocket closed (code=%s)", exc.code)
            yield RealtimeSTTEvent(kind="closed")
        except Exception as exc:
            logger.warning("ElevenLabs realtime STT receive failure (%s)", type(exc).__name__)
            yield RealtimeSTTEvent(
                kind="error",
                error_code="STT_UNAVAILABLE",
                error_message="Real-time Speech-to-Text upstream connection interrupted.",
            )

    async def close(self) -> None:
        ws = self._ws
        self._ws = None
        if ws is not None:
            with contextlib.suppress(Exception):
                await ws.close()
