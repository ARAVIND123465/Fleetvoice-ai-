"""Async ElevenLabs Text-to-Speech provider via official REST API."""

import asyncio
import logging
import time
from typing import Any

import httpx

from app.ai.prompts.logistics_prompt import redact_sensitive_text
from app.ai.speech.base import BaseTTSProvider, TTSSynthesisResult
from app.ai.speech.language_mapper import get_tts_model_spec
from app.core.exceptions import (
    GeneratedAudioTooLargeError,
    InvalidGeneratedAudioError,
    TTSConfigurationError,
    TTSCreditsExhaustedError,
    TTSInsufficientPermissionsError,
    TTSProviderError,
    TTSRateLimitError,
    TTSServiceUnavailableError,
    TTSTimeoutError,
    TTSVoiceUnavailableError,
    UnsupportedTTSOutputFormatError,
)

logger = logging.getLogger("fleetvoice.api.speech.elevenlabs_tts")

# Supported ElevenLabs output formats -> HTTP MIME type
OUTPUT_FORMAT_MIME_TYPES: dict[str, str] = {
    "mp3_44100_128": "audio/mpeg",
    "mp3_44100_96": "audio/mpeg",
    "mp3_44100_64": "audio/mpeg",
    "mp3_22050_32": "audio/mpeg",
    "pcm_16000": "audio/pcm",
    "pcm_22050": "audio/pcm",
    "pcm_24000": "audio/pcm",
    "ulaw_8000": "audio/basic",
}


def resolve_output_mime_type(output_format: str) -> str:
    """Validate configured ElevenLabs output_format and return its HTTP Content-Type."""
    cleaned = output_format.strip()
    mime = OUTPUT_FORMAT_MIME_TYPES.get(cleaned)
    if mime is None:
        raise UnsupportedTTSOutputFormatError(output_format)
    return mime


def build_elevenlabs_tts_payload(
    *,
    text: str,
    model_id: str,
    language_code: str | None,
) -> dict[str, Any]:
    """Construct model-compatible JSON body shared cleanly by batch & streaming TTS."""
    spec = get_tts_model_spec(model_id)
    if spec.use_v3_stability_mode:
        voice_settings: dict[str, Any] = {"stability": 0.5}
    else:
        voice_settings = {
            "stability": 0.55,
            "similarity_boost": 0.75,
            "use_speaker_boost": True,
        }

    body: dict[str, Any] = {
        "text": text,
        "model_id": model_id,
        "voice_settings": voice_settings,
    }
    if language_code and spec.accepts_language_code_param:
        body["language_code"] = language_code
    return body


class ElevenLabsTTSProvider(BaseTTSProvider):
    """Calls POST /v1/text-to-speech/{voice_id} asynchronously using httpx."""

    provider_name = "elevenlabs"

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str = "https://api.elevenlabs.io",
        timeout_seconds: int = 30,
        max_retries: int = 1,
        max_audio_bytes: int = 5 * 1024 * 1024,
        enable_logging: bool | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key.strip()
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._max_retries = max_retries
        self._max_audio_bytes = max_audio_bytes
        self._enable_logging = enable_logging
        self._transport = transport

    @staticmethod
    def _extract_error_message(response: httpx.Response) -> str:
        try:
            data = response.json()
            detail = data.get("detail")
            if isinstance(detail, dict):
                raw = str(detail.get("message") or detail.get("status") or "")
            elif isinstance(detail, list):
                raw = "; ".join(str(item.get("msg", item)) for item in detail)
            else:
                raw = str(detail or response.text)
        except Exception:
            raw = response.text
        return redact_sensitive_text(raw)[:200].lower()

    def _raise_mapped_http_error(self, response: httpx.Response, *, model_id: str) -> None:
        status_code = response.status_code
        summary = self._extract_error_message(response)
        logger.warning("ElevenLabs TTS request failed HTTP %s (%s)", status_code, summary)

        if status_code == 401:
            raise TTSConfigurationError("Invalid ElevenLabs API credentials.")
        if status_code == 402 or any(
            kw in summary for kw in ("quota", "credit", "insufficient_credits", "billing")
        ):
            raise TTSCreditsExhaustedError()
        if status_code == 403:
            raise TTSInsufficientPermissionsError()
        if status_code in (400, 404, 422):
            if "voice" in summary or "voice_not_found" in summary:
                raise TTSVoiceUnavailableError()
            if "model" in summary or "not_found" in summary:
                raise TTSConfigurationError(
                    f"Configured TTS model '{model_id}' is unavailable or unsupported."
                )
            if "output_format" in summary:
                raise TTSConfigurationError(
                    "Configured TTS output format is unsupported on this plan."
                )
            raise TTSProviderError("ElevenLabs rejected the Text-to-Speech request parameters.")
        if status_code == 429:
            raise TTSRateLimitError("ElevenLabs TTS rate limit exceeded. Retry shortly.")
        if status_code >= 500:
            raise TTSServiceUnavailableError()
        raise TTSProviderError()

    def _build_request_body(
        self,
        *,
        text: str,
        model_id: str,
        language_code: str | None,
    ) -> dict[str, Any]:
        spec = get_tts_model_spec(model_id)
        if spec.use_v3_stability_mode:
            voice_settings: dict[str, Any] = {"stability": 0.5}
        else:
            voice_settings = {
                "stability": 0.55,
                "similarity_boost": 0.75,
                "use_speaker_boost": True,
            }

        body: dict[str, Any] = {
            "text": text,
            "model_id": model_id,
            "voice_settings": voice_settings,
        }
        if language_code and spec.accepts_language_code_param:
            body["language_code"] = language_code
        return body

    async def synthesize(
        self,
        *,
        text: str,
        voice_id: str,
        model_id: str,
        output_format: str,
        language_code: str | None,
    ) -> TTSSynthesisResult:
        """Synthesize spoken audio asynchronously via POST /v1/text-to-speech/{voice_id}."""
        if not self._api_key:
            raise TTSConfigurationError("ELEVENLABS_API_KEY is not configured.")
        if not voice_id.strip():
            raise TTSConfigurationError("TTS_VOICE_ID is not configured.")
        if not model_id.strip():
            raise TTSConfigurationError("TTS_MODEL is not configured.")

        content_type = resolve_output_mime_type(output_format)
        url = f"{self._base_url}/v1/text-to-speech/{voice_id.strip()}"
        headers = {
            "xi-api-key": self._api_key,
            "Content-Type": "application/json",
            "Accept": content_type,
        }
        params: dict[str, str] = {"output_format": output_format.strip()}
        if self._enable_logging is not None:
            params["enable_logging"] = "true" if self._enable_logging else "false"

        payload = build_elevenlabs_tts_payload(
            text=text,
            model_id=model_id.strip(),
            language_code=language_code,
        )

        spec = get_tts_model_spec(model_id)
        char_count = len(text)
        est_credits = round(char_count * spec.credits_per_char, 2)
        attempts = self._max_retries + 1
        start = time.perf_counter()

        async with httpx.AsyncClient(
            timeout=self._timeout_seconds,
            transport=self._transport,
        ) as client:
            for attempt in range(attempts):
                try:
                    async with client.stream(
                        "POST",
                        url,
                        headers=headers,
                        params=params,
                        json=payload,
                    ) as response:
                        if response.status_code == 200:
                            chunks: list[bytes] = []
                            total = 0
                            async for chunk in response.aiter_bytes(chunk_size=32768):
                                total += len(chunk)
                                if total > self._max_audio_bytes:
                                    raise GeneratedAudioTooLargeError(self._max_audio_bytes)
                                chunks.append(chunk)

                            audio_bytes = b"".join(chunks)
                            if not audio_bytes:
                                raise InvalidGeneratedAudioError()

                            latency_ms = max(1, round((time.perf_counter() - start) * 1000))
                            return TTSSynthesisResult(
                                audio_bytes=audio_bytes,
                                content_type=content_type,
                                output_format=output_format.strip(),
                                provider=self.provider_name,
                                model=model_id.strip(),
                                voice_id=voice_id.strip(),
                                character_count=char_count,
                                estimated_credits=est_credits,
                                latency_ms=latency_ms,
                            )

                        # Read bounded error JSON body safely before handling retries
                        await response.aread()
                        if (
                            response.status_code in (429, 500, 502, 503, 504)
                            and attempt + 1 < attempts
                        ):
                            summary = self._extract_error_message(response)
                            if any(k in summary for k in ("quota", "credit", "billing")):
                                self._raise_mapped_http_error(response, model_id=model_id)
                            await asyncio.sleep(min(0.25 * (attempt + 1), 1.0))
                            continue

                        self._raise_mapped_http_error(response, model_id=model_id)

                except (GeneratedAudioTooLargeError, InvalidGeneratedAudioError):
                    raise
                except httpx.TimeoutException as exc:
                    logger.warning("ElevenLabs TTS timeout on attempt %s", attempt + 1)
                    if attempt + 1 < attempts:
                        await asyncio.sleep(min(0.25 * (attempt + 1), 1.0))
                        continue
                    raise TTSTimeoutError() from exc
                except httpx.RequestError as exc:
                    logger.warning("ElevenLabs TTS transport error (%s)", type(exc).__name__)
                    if attempt + 1 < attempts:
                        await asyncio.sleep(min(0.25 * (attempt + 1), 1.0))
                        continue
                    raise TTSServiceUnavailableError() from exc

        raise TTSProviderError()

    async def fetch_account_voice_ids(self) -> set[str] | None:
        """Fetch GET /v1/voices once per cache TTL; return None on non-fatal error."""
        if not self._api_key:
            return None

        url = f"{self._base_url}/v1/voices"
        headers = {"xi-api-key": self._api_key}
        try:
            async with httpx.AsyncClient(
                timeout=min(self._timeout_seconds, 10),
                transport=self._transport,
            ) as client:
                resp = await client.get(url, headers=headers)
                if resp.status_code != 200:
                    logger.warning("ElevenLabs GET /v1/voices returned HTTP %s", resp.status_code)
                    return None
                data = resp.json()
                voices = data.get("voices")
                if not isinstance(voices, list):
                    return None
                return {
                    str(v["voice_id"]) for v in voices if isinstance(v, dict) and v.get("voice_id")
                }
        except Exception as exc:
            logger.warning("Could not refresh ElevenLabs voice list (%s)", type(exc).__name__)
            return None
