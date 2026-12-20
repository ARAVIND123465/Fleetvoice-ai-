"""Async ElevenLabs Scribe Speech-to-Text provider via official documented REST API."""

import asyncio
import logging
import time

import httpx

from app.ai.prompts.logistics_prompt import redact_sensitive_text
from app.ai.speech.base import BaseSTTProvider, STTResult, STTWordTimestamp
from app.core.exceptions import (
    EmptyTranscriptionError,
    STTConfigurationError,
    STTCreditsExhaustedError,
    STTInsufficientPermissionsError,
    STTProviderError,
    STTRateLimitError,
    STTServiceUnavailableError,
    STTTimeoutError,
)

logger = logging.getLogger("fleetvoice.api.speech.elevenlabs")


class ElevenLabsSTTProvider(BaseSTTProvider):
    """Calls POST /v1/speech-to-text asynchronously using httpx without blocking event loop."""

    provider_name = "elevenlabs"

    def __init__(
        self,
        *,
        api_key: str,
        model: str = "scribe_v3",
        base_url: str = "https://api.elevenlabs.io",
        timeout_seconds: int = 30,
        max_retries: int = 1,
        enable_logging: bool | None = None,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key.strip()
        self._model = model.strip()
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._max_retries = max_retries
        self._enable_logging = enable_logging
        self._transport = transport

    @staticmethod
    def _extract_error_message(response: httpx.Response) -> str:
        """Extract provider detail message safely and redact accidental tokens."""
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

    def _raise_mapped_http_error(self, response: httpx.Response) -> None:
        """Convert vendor HTTP failure into deterministic application exception."""
        status_code = response.status_code
        summary = self._extract_error_message(response)
        logger.warning("ElevenLabs STT request failed HTTP %s (%s)", status_code, summary)

        if status_code == 401:
            raise STTConfigurationError("Invalid ElevenLabs API credentials.")
        if status_code == 402 or any(
            kw in summary for kw in ("quota", "credit", "insufficient_credits", "billing")
        ):
            raise STTCreditsExhaustedError()
        if status_code == 403:
            raise STTInsufficientPermissionsError()
        if status_code in (400, 404, 422):
            if "model" in summary or "not_found" in summary or "unsupported" in summary:
                raise STTConfigurationError(
                    f"Configured STT model '{self._model}' is unavailable or unsupported."
                )
            raise STTProviderError("ElevenLabs rejected the audio transcription request.")
        if status_code == 429:
            raise STTRateLimitError("ElevenLabs API rate limit exceeded. Retry shortly.")
        if status_code >= 500:
            raise STTServiceUnavailableError()
        raise STTProviderError()

    async def transcribe(
        self,
        *,
        audio_bytes: bytes,
        filename: str,
        content_type: str,
        language_code: str | None,
        request_timestamps: bool = False,
        secondary_language_codes: list[str] | None = None,
    ) -> STTResult:
        """Submit audio bytes cleanly as multipart form data to ElevenLabs Scribe."""
        if not self._api_key:
            raise STTConfigurationError("ELEVENLABS_API_KEY is not configured.")
        if not self._model:
            raise STTConfigurationError("STT_MODEL is not configured.")

        url = f"{self._base_url}/v1/speech-to-text"
        headers = {"xi-api-key": self._api_key}
        params: dict[str, str] = {}
        if self._enable_logging is not None:
            params["enable_logging"] = "true" if self._enable_logging else "false"

        # Disable unneeded features for single-speaker logistics assistant by default
        form_items: list[tuple[str, str]] = [
            ("model_id", self._model),
            ("diarize", "false"),
            ("tag_audio_events", "false"),
            ("timestamps_granularity", "word" if request_timestamps else "none"),
        ]
        if language_code is not None:
            form_items.append(("language_code", language_code))
        if secondary_language_codes and self._model == "scribe_v3":
            for sec_code in secondary_language_codes:
                form_items.append(("secondary_language_codes", sec_code))

        attempts = self._max_retries + 1
        start = time.perf_counter()

        async with httpx.AsyncClient(
            timeout=self._timeout_seconds,
            transport=self._transport,
        ) as client:
            for attempt in range(attempts):
                try:
                    response = await client.post(
                        url,
                        headers=headers,
                        params=params or None,
                        data=dict(form_items)
                        if not (secondary_language_codes and self._model == "scribe_v3")
                        else form_items,
                        files={"file": (filename, audio_bytes, content_type)},
                    )

                    if response.status_code == 200:
                        payload = response.json()
                        text = str(payload.get("text") or "").strip()
                        if not text:
                            raise EmptyTranscriptionError()

                        detected_code_raw = payload.get("language_code")
                        detected_code = str(detected_code_raw) if detected_code_raw else None
                        raw_prob = payload.get("language_probability")
                        lang_prob = float(raw_prob) if isinstance(raw_prob, int | float) else None

                        words_list: list[STTWordTimestamp] = []
                        if request_timestamps and isinstance(payload.get("words"), list):
                            for w in payload["words"]:
                                if not isinstance(w, dict) or "text" not in w:
                                    continue
                                words_list.append(
                                    STTWordTimestamp(
                                        text=str(w["text"]),
                                        start_seconds=(
                                            float(w["start"])
                                            if isinstance(w.get("start"), int | float)
                                            else None
                                        ),
                                        end_seconds=(
                                            float(w["end"])
                                            if isinstance(w.get("end"), int | float)
                                            else None
                                        ),
                                    )
                                )

                        latency_ms = max(1, round((time.perf_counter() - start) * 1000))
                        return STTResult(
                            transcript=text,
                            detected_language_code=detected_code,
                            language_probability=lang_prob,
                            provider=self.provider_name,
                            model=self._model,
                            latency_ms=latency_ms,
                            words=tuple(words_list),
                        )

                    # Never retry 400/401/402/403/404/422 errors or credit exhaustion
                    if response.status_code in (429, 500, 502, 503, 504) and attempt + 1 < attempts:
                        summary = self._extract_error_message(response)
                        if any(k in summary for k in ("quota", "credit", "billing")):
                            self._raise_mapped_http_error(response)
                        await asyncio.sleep(min(0.25 * (attempt + 1), 1.0))
                        continue

                    self._raise_mapped_http_error(response)

                except httpx.TimeoutException as exc:
                    logger.warning("ElevenLabs STT timeout on attempt %s", attempt + 1)
                    if attempt + 1 < attempts:
                        await asyncio.sleep(min(0.25 * (attempt + 1), 1.0))
                        continue
                    raise STTTimeoutError() from exc

                except httpx.RequestError as exc:
                    logger.warning("ElevenLabs transport error (%s)", type(exc).__name__)
                    if attempt + 1 < attempts:
                        await asyncio.sleep(min(0.25 * (attempt + 1), 1.0))
                        continue
                    raise STTServiceUnavailableError() from exc

                except (
                    EmptyTranscriptionError,
                    STTConfigurationError,
                    STTCreditsExhaustedError,
                    STTInsufficientPermissionsError,
                    STTProviderError,
                    STTRateLimitError,
                    STTServiceUnavailableError,
                    STTTimeoutError,
                ):
                    raise

        raise STTServiceUnavailableError()
