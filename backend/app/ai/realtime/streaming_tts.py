"""Progressive async ElevenLabs Text-to-Speech streaming adapter cleanly aligned for PCM/MP3."""

import asyncio
import logging
import time
from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass

import httpx

from app.ai.prompts.logistics_prompt import redact_sensitive_text
from app.ai.speech.elevenlabs_tts import build_elevenlabs_tts_payload, resolve_output_mime_type
from app.core.exceptions import (
    GeneratedAudioTooLargeError,
    TTSConfigurationError,
    TTSCreditsExhaustedError,
    TTSInsufficientPermissionsError,
    TTSProviderError,
    TTSRateLimitError,
    TTSServiceUnavailableError,
    TTSTimeoutError,
    TTSVoiceUnavailableError,
)

logger = logging.getLogger("fleetvoice.api.realtime.tts")


@dataclass(frozen=True)
class TTSStreamChunk:
    """Single audio chunk yielded incrementally from ElevenLabs /stream endpoint."""

    audio_bytes: bytes
    chunk_seq: int
    is_first_byte: bool
    elapsed_ms: int


class BaseStreamingTTSClient(ABC):
    """Provider-agnostic interface for streaming Text-to-Speech generators."""

    provider_name: str = "elevenlabs"

    @abstractmethod
    async def stream_speech(
        self,
        *,
        text: str,
        voice_id: str,
        model_id: str,
        output_format: str,
        language_code: str | None,
    ) -> AsyncIterator[TTSStreamChunk]:
        """Yield incremental audio chunks cleanly with cancellation support."""
        if False:  # pragma: no cover - typing helper for AsyncIterator
            yield TTSStreamChunk(b"", 0, True, 1)


class ElevenLabsStreamingTTSClient(BaseStreamingTTSClient):
    """Streams speech from POST /v1/text-to-speech/{voice_id}/stream asynchronously."""

    provider_name = "elevenlabs"

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str = "https://api.elevenlabs.io",
        timeout_seconds: int = 30,
        max_audio_bytes: int = 5 * 1024 * 1024,
        enable_logging: bool | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key.strip()
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._max_audio_bytes = max_audio_bytes
        self._enable_logging = enable_logging
        self._transport = transport

    @staticmethod
    def _map_http_error(response: httpx.Response, *, model_id: str) -> None:
        status_code = response.status_code
        summary = redact_sensitive_text(response.text)[:180].lower()
        logger.warning("ElevenLabs streaming TTS error HTTP %s (%s)", status_code, summary)
        if status_code == 401:
            raise TTSConfigurationError("Invalid ElevenLabs API credentials.")
        if status_code == 402 or any(k in summary for k in ("quota", "credit", "billing")):
            raise TTSCreditsExhaustedError()
        if status_code == 403:
            raise TTSInsufficientPermissionsError()
        if status_code in (400, 404, 422):
            if "voice" in summary:
                raise TTSVoiceUnavailableError()
            if "model" in summary or "not_found" in summary or "output_format" in summary:
                raise TTSConfigurationError(
                    f"Configured streaming TTS model '{model_id}' or format is unavailable."
                )
            raise TTSProviderError("ElevenLabs rejected streaming TTS parameters.")
        if status_code == 429:
            raise TTSRateLimitError("ElevenLabs TTS rate limit exceeded.")
        if status_code >= 500:
            raise TTSServiceUnavailableError()
        raise TTSProviderError()

    async def stream_speech(
        self,
        *,
        text: str,
        voice_id: str,
        model_id: str,
        output_format: str,
        language_code: str | None,
    ) -> AsyncIterator[TTSStreamChunk]:
        """Yield progressive audio bytes; aligns PCM16 outputs evenly on 2-byte samples."""
        if not self._api_key:
            raise TTSConfigurationError("ELEVENLABS_API_KEY is not configured.")
        if not voice_id.strip():
            raise TTSConfigurationError("TTS_VOICE_ID is not configured.")

        mime_type = resolve_output_mime_type(output_format)
        is_pcm = output_format.strip().lower().startswith("pcm_")
        url = f"{self._base_url}/v1/text-to-speech/{voice_id.strip()}/stream"
        headers = {
            "xi-api-key": self._api_key,
            "Content-Type": "application/json",
            "Accept": mime_type,
        }
        params: dict[str, str] = {"output_format": output_format.strip()}
        if self._enable_logging is not None:
            params["enable_logging"] = "true" if self._enable_logging else "false"

        body = build_elevenlabs_tts_payload(
            text=text,
            model_id=model_id.strip(),
            language_code=language_code,
        )

        start = time.perf_counter()
        total_bytes = 0
        chunk_seq = 0
        pcm_carry = b""

        try:
            async with (
                httpx.AsyncClient(
                    timeout=self._timeout_seconds,
                    transport=self._transport,
                ) as client,
                client.stream("POST", url, headers=headers, params=params, json=body) as response,
            ):
                if response.status_code != 200:
                    await response.aread()
                    self._map_http_error(response, model_id=model_id)

                async for raw_chunk in response.aiter_bytes(chunk_size=8192):
                    if not raw_chunk:
                        continue
                    total_bytes += len(raw_chunk)
                    if total_bytes > self._max_audio_bytes:
                        raise GeneratedAudioTooLargeError(self._max_audio_bytes)

                    payload = pcm_carry + raw_chunk if is_pcm else raw_chunk
                    if is_pcm:
                        if len(payload) % 2 == 1:
                            pcm_carry = payload[-1:]
                            payload = payload[:-1]
                        else:
                            pcm_carry = b""
                        if not payload:
                            continue

                    elapsed_ms = max(1, round((time.perf_counter() - start) * 1000))
                    yield TTSStreamChunk(
                        audio_bytes=payload,
                        chunk_seq=chunk_seq,
                        is_first_byte=(chunk_seq == 0),
                        elapsed_ms=elapsed_ms,
                    )
                    chunk_seq += 1

                if total_bytes == 0:
                    raise TTSProviderError("Streaming TTS returned zero audio bytes.")

        except asyncio.CancelledError:
            # Clean early stream abort on manual user interrupt
            raise
        except httpx.TimeoutException as exc:
            raise TTSTimeoutError() from exc
        except httpx.RequestError as exc:
            raise TTSServiceUnavailableError() from exc
