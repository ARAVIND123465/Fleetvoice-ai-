"""Official Google Gen AI SDK (google-genai) provider with retries and safe errors."""

import asyncio
import logging
import time
from collections.abc import AsyncIterator, Sequence

import httpx
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.ai.llm.base import (
    BaseLLMProvider,
    LLMGenerationResult,
    LLMMessage,
    LLMStreamChunk,
    LLMUsageMetrics,
)
from app.ai.prompts.logistics_prompt import redact_sensitive_text
from app.core.exceptions import LLMConfigurationError, LLMProviderError, LLMTimeoutError

logger = logging.getLogger("fleetvoice.api.ai.gemini")


class GeminiLLMProvider(BaseLLMProvider):
    """Wraps google-genai Client with timeouts, bounded transient retries, and key isolation."""

    def __init__(
        self,
        *,
        api_key: str,
        model: str,
        temperature: float = 0.3,
        max_output_tokens: int = 512,
        timeout_seconds: int = 30,
        max_retries: int = 2,
        client: genai.Client | None = None,
    ) -> None:
        self._api_key = api_key.strip()
        self._model = model.strip()
        self._temperature = temperature
        self._max_output_tokens = max_output_tokens
        self._timeout_seconds = timeout_seconds
        self._max_retries = max_retries
        self._injected_client = client

    def _get_client(self) -> genai.Client:
        if not self._api_key:
            raise LLMConfigurationError("GEMINI_API_KEY is not configured.")
        if not self._model:
            raise LLMConfigurationError("GEMINI_MODEL is not configured.")
        if self._injected_client is not None:
            return self._injected_client
        # google-genai HttpOptions.timeout expects milliseconds
        return genai.Client(
            api_key=self._api_key,
            http_options=types.HttpOptions(timeout=self._timeout_seconds * 1000),
        )

    @staticmethod
    def _build_contents(
        history: Sequence[LLMMessage],
        user_message: str,
    ) -> list[types.Content]:
        contents = [
            types.Content(
                role=turn.role,
                parts=[types.Part.from_text(text=turn.content)],
            )
            for turn in history
        ]
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=user_message)],
            )
        )
        return contents

    @staticmethod
    def _extract_usage(response: object) -> LLMUsageMetrics | None:
        meta = getattr(response, "usage_metadata", None)
        if meta is None:
            return None
        return LLMUsageMetrics(
            prompt_tokens=getattr(meta, "prompt_token_count", None),
            candidates_tokens=getattr(meta, "candidates_token_count", None),
            total_tokens=getattr(meta, "total_token_count", None),
        )

    def generate_reply(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> LLMGenerationResult:
        """Invoke Gemini generate_content synchronously with bounded transient retries."""
        client = self._get_client()
        contents = self._build_contents(history, user_message)
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=self._temperature,
            max_output_tokens=self._max_output_tokens,
        )

        attempts = self._max_retries + 1
        start = time.perf_counter()

        for attempt in range(attempts):
            try:
                response = client.models.generate_content(
                    model=self._model,
                    contents=contents,
                    config=config,
                )
                reply_text = (getattr(response, "text", None) or "").strip()
                if not reply_text:
                    raise LLMProviderError("Gemini returned an empty response payload.")

                latency_ms = max(1, round((time.perf_counter() - start) * 1000))
                return LLMGenerationResult(
                    text=reply_text,
                    model=self._model,
                    latency_ms=latency_ms,
                    usage=self._extract_usage(response),
                )

            except (TimeoutError, httpx.TimeoutException) as exc:
                logger.warning("Gemini request timed out on attempt %s", attempt + 1)
                if attempt + 1 < attempts:
                    time.sleep(min(0.25 * (attempt + 1), 1.0))
                    continue
                raise LLMTimeoutError() from exc

            except genai_errors.ServerError as exc:
                status_code = getattr(exc, "code", 500)
                logger.warning(
                    "Gemini transient server error HTTP %s on attempt %s",
                    status_code,
                    attempt + 1,
                )
                if attempt + 1 < attempts:
                    time.sleep(min(0.25 * (attempt + 1), 1.0))
                    continue
                raise LLMProviderError() from exc

            except genai_errors.ClientError as exc:
                code = getattr(exc, "code", 400)
                safe_summary = redact_sensitive_text(str(exc))[:140]
                logger.warning("Gemini client error HTTP %s (%s)", code, safe_summary)
                if code == 429 and attempt + 1 < attempts:
                    time.sleep(min(0.25 * (attempt + 1), 1.0))
                    continue
                if code in (401, 403, 404):
                    raise LLMConfigurationError(
                        "Invalid Gemini provider credentials or model configuration."
                    ) from exc
                raise LLMProviderError() from exc

            except genai_errors.APIError as exc:
                logger.warning("Gemini API error (%s)", type(exc).__name__)
                raise LLMProviderError() from exc

            except (LLMConfigurationError, LLMProviderError, LLMTimeoutError):
                raise

            except Exception as exc:
                logger.warning("Unexpected LLM invocation failure (%s)", type(exc).__name__)
                raise LLMProviderError() from exc

        raise LLMProviderError()

    async def stream_reply(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> AsyncIterator[LLMStreamChunk]:
        """Stream Gemini response chunks asynchronously with timeout and cancellation safety."""
        client = self._get_client()
        contents = self._build_contents(history, user_message)
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=self._temperature,
            max_output_tokens=self._max_output_tokens,
        )

        emitted_any = False
        last_usage: LLMUsageMetrics | None = None
        async_stream = None

        try:
            async with asyncio.timeout(self._timeout_seconds):
                async_stream = await client.aio.models.generate_content_stream(
                    model=self._model,
                    contents=contents,
                    config=config,
                )
                async for chunk in async_stream:
                    usage = self._extract_usage(chunk)
                    if usage is not None:
                        last_usage = usage
                    delta = getattr(chunk, "text", None) or ""
                    if delta:
                        emitted_any = True
                        yield LLMStreamChunk(text_delta=delta, is_final=False)

                if not emitted_any:
                    raise LLMProviderError("Gemini stream produced no text output.")

                yield LLMStreamChunk(text_delta="", is_final=True, usage=last_usage)

        except TimeoutError as exc:
            logger.warning("Gemini streaming request timed out")
            raise LLMTimeoutError() from exc
        except genai_errors.ServerError as exc:
            logger.warning("Gemini streaming server error HTTP %s", getattr(exc, "code", 500))
            raise LLMProviderError() from exc
        except genai_errors.ClientError as exc:
            code = getattr(exc, "code", 400)
            logger.warning("Gemini streaming client error HTTP %s", code)
            if code in (401, 403, 404):
                raise LLMConfigurationError(
                    "Invalid Gemini provider credentials or model configuration."
                ) from exc
            raise LLMProviderError() from exc
        except (LLMConfigurationError, LLMProviderError, LLMTimeoutError):
            raise
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.warning("Unexpected Gemini streaming failure (%s)", type(exc).__name__)
            raise LLMProviderError() from exc
        finally:
            if async_stream is not None and hasattr(async_stream, "aclose"):
                await async_stream.aclose()

    def count_tokens(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> int | None:
        """Measure token count via Gemini count_tokens API when client configured; else None."""
        if not self._api_key or not self._model:
            return None
        try:
            client = self._get_client()
            contents = self._build_contents(history, user_message)
            res = client.models.count_tokens(
                model=self._model,
                contents=contents,
                config=types.CountTokensConfig(system_instruction=system_instruction),
            )
            total = getattr(res, "total_tokens", None)
            return int(total) if isinstance(total, int) and total >= 0 else None
        except Exception:
            return None
