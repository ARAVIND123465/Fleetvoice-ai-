"""Standardized FastAPI exception handlers preserving request correlation IDs."""

import logging
import uuid
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import request_id_ctx
from app.schemas.common import ErrorBody, ErrorEnvelope

logger = logging.getLogger("fleetvoice.api.exceptions")


class AppAPIError(Exception):
    """Base application exception rendering consistent JSON errors."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        *,
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


class ResourceNotFoundError(AppAPIError):
    """Domain-level 404 exception helper."""

    def __init__(self, message: str = "Requested resource was not found.") -> None:
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            code="NOT_FOUND",
            message=message,
        )


class DatabaseConnectionError(AppAPIError):
    """Safe 503 error raised when PostgreSQL cannot be reached without leaking credentials."""

    def __init__(self, message: str = "Database service is currently unavailable.") -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="DATABASE_UNAVAILABLE",
            message=message,
        )


class LLMConfigurationError(AppAPIError):
    """Safe 503 error when Gemini API key or model configuration is missing or invalid."""

    def __init__(
        self,
        message: str = "LLM provider is not properly configured on the backend.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="LLM_NOT_CONFIGURED",
            message=message,
        )


class LLMTimeoutError(AppAPIError):
    """Safe 504 error raised when upstream Gemini generation times out."""

    def __init__(
        self,
        message: str = "The AI assistant timed out before completing a response.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            code="LLM_TIMEOUT",
            message=message,
        )


class LLMProviderError(AppAPIError):
    """Safe 502 error raised when upstream Gemini API returns an error."""

    def __init__(
        self,
        message: str = "The AI provider could not process the request right now.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="LLM_PROVIDER_ERROR",
            message=message,
        )


class RateLimitExceededError(AppAPIError):
    """HTTP 429 error raised when client exceeds development rate limits."""

    def __init__(
        self,
        message: str = "Too many AI chat requests. Please wait briefly and try again.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="RATE_LIMIT_EXCEEDED",
            message=message,
        )


class STTConfigurationError(AppAPIError):
    """HTTP 503 error for missing ElevenLabs key, bad auth, or unsupported STT model."""

    def __init__(
        self,
        message: str = "Speech-to-Text provider is not properly configured.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="STT_NOT_CONFIGURED",
            message=message,
        )


class STTInsufficientPermissionsError(AppAPIError):
    """HTTP 403 error when provider rejects account permissions."""

    def __init__(
        self,
        message: str = "ElevenLabs API credentials lack Speech-to-Text permission.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="STT_FORBIDDEN",
            message=message,
        )


class STTCreditsExhaustedError(AppAPIError):
    """HTTP 402 error when free-tier or account credits are exhausted."""

    def __init__(
        self,
        message: str = "Speech-to-Text provider credits or quota are exhausted.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            code="STT_CREDITS_EXHAUSTED",
            message=message,
        )


class STTRateLimitError(AppAPIError):
    """HTTP 429 error raised for client bursts, concurrency limits, or provider throttles."""

    def __init__(
        self,
        message: str = "Speech-to-Text request rate or concurrency limit exceeded.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="STT_RATE_LIMIT_EXCEEDED",
            message=message,
        )


class STTUsageBudgetExceededError(AppAPIError):
    """HTTP 429 error raised when local estimated free-tier audio budget is exhausted."""

    def __init__(
        self,
        message: str = "Local estimated STT free-tier audio budget has been reached.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="STT_USAGE_BUDGET_EXCEEDED",
            message=message,
        )


class STTTimeoutError(AppAPIError):
    """HTTP 504 error raised when STT transcription times out."""

    def __init__(
        self,
        message: str = "Speech-to-Text provider timed out before returning a transcript.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            code="STT_TIMEOUT",
            message=message,
        )


class STTServiceUnavailableError(AppAPIError):
    """HTTP 503 error raised when upstream STT service is unavailable."""

    def __init__(
        self,
        message: str = "Speech-to-Text service is temporarily unavailable.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="STT_UNAVAILABLE",
            message=message,
        )


class STTProviderError(AppAPIError):
    """HTTP 502 error raised for upstream STT provider failures."""

    def __init__(
        self,
        message: str = "Speech-to-Text provider returned an upstream error.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="STT_PROVIDER_ERROR",
            message=message,
        )


class InvalidAudioError(AppAPIError):
    """HTTP 400 error raised for corrupted or mismatched audio containers."""

    def __init__(self, message: str = "Uploaded audio file is invalid or corrupted.") -> None:
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_AUDIO",
            message=message,
        )


class EmptyAudioError(AppAPIError):
    """HTTP 400 error raised when uploaded audio contains zero bytes."""

    def __init__(self, message: str = "Uploaded audio file is empty.") -> None:
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="EMPTY_AUDIO",
            message=message,
        )


class UnsupportedAudioFormatError(AppAPIError):
    """HTTP 415 error raised for unsupported audio MIME types or container codecs."""

    def __init__(
        self,
        message: str = (
            "Unsupported audio format. Supported formats: WAV, MP3, WebM, OGG, M4A, FLAC."
        ),
    ) -> None:
        super().__init__(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            code="UNSUPPORTED_AUDIO_FORMAT",
            message=message,
        )


class AudioTooLargeError(AppAPIError):
    """HTTP 413 error raised when uploaded audio exceeds size limits."""

    def __init__(self, max_mb: int) -> None:
        super().__init__(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            code="AUDIO_TOO_LARGE",
            message=f"Uploaded audio exceeds maximum {max_mb} MB limit.",
        )


class AudioDurationExceededError(AppAPIError):
    """HTTP 422 error raised when audio duration exceeds the allowed maximum."""

    def __init__(self, max_seconds: int) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="AUDIO_DURATION_EXCEEDED",
            message=f"Audio duration exceeds maximum {max_seconds}-second limit.",
        )


class UnsupportedLanguageError(AppAPIError):
    """HTTP 422 error raised when requested or required spoken language is unsupported."""

    def __init__(self, language: str) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="UNSUPPORTED_LANGUAGE",
            message=(
                f"Unsupported language '{language}'. Supported codes: "
                "en-IN, ta-IN, hi-IN, kn-IN (or auto)."
            ),
        )


class EmptyTranscriptionError(AppAPIError):
    """HTTP 422 error raised when no recognizable speech is detected in the audio."""

    def __init__(
        self,
        message: str = "No recognizable speech was detected in the uploaded audio.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="EMPTY_TRANSCRIPTION",
            message=message,
        )


class TTSConfigurationError(AppAPIError):
    """HTTP 503 error for missing ElevenLabs TTS config, credentials, or unsupported model."""

    def __init__(
        self,
        message: str = "Text-to-Speech provider is not properly configured.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="TTS_NOT_CONFIGURED",
            message=message,
        )


class TTSInsufficientPermissionsError(AppAPIError):
    """HTTP 403 error when provider rejects Text-to-Speech API permissions."""

    def __init__(
        self,
        message: str = "ElevenLabs API credentials lack Text-to-Speech permission.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="TTS_FORBIDDEN",
            message=message,
        )


class TTSCreditsExhaustedError(AppAPIError):
    """HTTP 402 error when ElevenLabs character credits or quota are exhausted."""

    def __init__(
        self,
        message: str = "Text-to-Speech provider credits or quota are exhausted.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            code="TTS_CREDITS_EXHAUSTED",
            message=message,
        )


class TTSRateLimitError(AppAPIError):
    """HTTP 429 error raised for TTS rate bursts, concurrency limits, or provider throttles."""

    def __init__(
        self,
        message: str = "Text-to-Speech request rate or concurrency limit exceeded.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="TTS_RATE_LIMIT_EXCEEDED",
            message=message,
        )


class TTSDailyBudgetExceededError(AppAPIError):
    """HTTP 429 error raised when local daily character safeguard budget is reached."""

    def __init__(
        self,
        message: str = "Daily Text-to-Speech character safeguard budget has been reached.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="TTS_DAILY_BUDGET_EXCEEDED",
            message=message,
        )


class TTSTimeoutError(AppAPIError):
    """HTTP 504 error raised when Text-to-Speech synthesis times out."""

    def __init__(
        self,
        message: str = "Text-to-Speech provider timed out before generating audio.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            code="TTS_TIMEOUT",
            message=message,
        )


class TTSServiceUnavailableError(AppAPIError):
    """HTTP 503 error raised when upstream Text-to-Speech service is unavailable."""

    def __init__(
        self,
        message: str = "Text-to-Speech service is temporarily unavailable.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="TTS_UNAVAILABLE",
            message=message,
        )


class TTSProviderError(AppAPIError):
    """HTTP 502 error raised for upstream Text-to-Speech provider failures."""

    def __init__(
        self,
        message: str = "Text-to-Speech provider returned an upstream error.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="TTS_PROVIDER_ERROR",
            message=message,
        )


class TTSVoiceNotFoundError(AppAPIError):
    """HTTP 404 error raised when requested voice profile identifier does not exist."""

    def __init__(self, profile_id: str) -> None:
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            code="VOICE_NOT_FOUND",
            message=f"Voice profile '{profile_id}' was not found.",
        )


class TTSVoiceUnavailableError(AppAPIError):
    """HTTP 503 error raised when requested voice profile is unavailable on the account."""

    def __init__(
        self,
        message: str = "Selected voice profile is not available for this account.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            code="VOICE_UNAVAILABLE",
            message=message,
        )


class UnsupportedTTSLanguageError(AppAPIError):
    """HTTP 422 error raised when a language is unsupported for the configured TTS model."""

    def __init__(self, message: str) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="UNSUPPORTED_TTS_LANGUAGE",
            message=message,
        )


class UnsupportedTTSOutputFormatError(AppAPIError):
    """HTTP 422 error raised when TTS output format is unrecognized or unsupported."""

    def __init__(self, output_format: str) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="UNSUPPORTED_TTS_OUTPUT_FORMAT",
            message=f"Unsupported TTS output format '{output_format}'.",
        )


class InvalidTTSInputError(AppAPIError):
    """HTTP 400 error raised when TTS input text is empty or contains invalid bytes."""

    def __init__(self, message: str = "Text input cannot be empty.") -> None:
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_TTS_INPUT",
            message=message,
        )


class TextTooLongError(AppAPIError):
    """HTTP 422 error raised when TTS text exceeds maximum allowed characters."""

    def __init__(self, max_chars: int) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="TEXT_TOO_LONG",
            message=f"Text exceeds maximum {max_chars}-character TTS limit.",
        )


class InvalidGeneratedAudioError(AppAPIError):
    """HTTP 502 error raised when provider returns empty or invalid audio bytes."""

    def __init__(
        self,
        message: str = "Text-to-Speech provider returned empty or invalid audio data.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="INVALID_GENERATED_AUDIO",
            message=message,
        )


class GeneratedAudioTooLargeError(AppAPIError):
    """HTTP 502 error raised when generated audio exceeds configured response size cap."""

    def __init__(self, max_bytes: int) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="GENERATED_AUDIO_TOO_LARGE",
            message=f"Generated audio exceeds maximum {max_bytes} byte limit.",
        )


class RealtimeDisabledError(AppAPIError):
    """HTTP 403 error raised when real-time voice streaming feature flag is disabled."""

    def __init__(
        self,
        message: str = "Real-time WebSocket voice streaming is disabled in this environment.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="REALTIME_VOICE_DISABLED",
            message=message,
        )


class RealtimeUnauthorizedError(AppAPIError):
    """HTTP 401 error raised for missing, expired, or invalid realtime session tokens."""

    def __init__(self, message: str = "Invalid or expired real-time voice session token.") -> None:
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="REALTIME_UNAUTHORIZED",
            message=message,
        )


class RealtimeCapacityError(AppAPIError):
    """HTTP 429 error raised when maximum concurrent realtime voice sessions are active."""

    def __init__(
        self,
        message: str = "Maximum concurrent real-time voice sessions reached. Please retry briefly.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="REALTIME_CAPACITY_EXCEEDED",
            message=message,
        )


class RealtimeBudgetExceededError(AppAPIError):
    """HTTP 429 error raised when daily realtime audio or character budgets are exhausted."""

    def __init__(
        self,
        message: str = "Daily real-time voice usage safeguard budget has been reached.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="REALTIME_BUDGET_EXCEEDED",
            message=message,
        )


class PublicDemoDisabledError(AppAPIError):
    """HTTP 403 error raised when public voice demo endpoints are disabled."""

    def __init__(
        self,
        message: str = (
            "Public Let's Talk voice demonstration is currently disabled in this environment."
        ),
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="PUBLIC_DEMO_DISABLED",
            message=message,
        )


class DemoUnauthorizedError(AppAPIError):
    """HTTP 401 error raised on missing, tampered, or mismatched demo session tokens."""

    def __init__(
        self,
        message: str = "Invalid, missing, or mismatched public demo session authorization.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="DEMO_UNAUTHORIZED",
            message=message,
        )


class DemoSessionExpiredError(AppAPIError):
    """HTTP 410 error raised when a public demo session lifetime or turn allowance has ended."""

    def __init__(
        self,
        message: str = (
            "This public voice demo session has expired. Start a new session to continue."
        ),
    ) -> None:
        super().__init__(
            status_code=status.HTTP_410_GONE,
            code="DEMO_SESSION_EXPIRED",
            message=message,
        )


class DemoCapacityError(AppAPIError):
    """HTTP 429 error raised when active public concurrent voice slots are full."""

    def __init__(
        self,
        message: str = (
            "A live public voice demo session is already active. Please retry shortly."
        ),
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="DEMO_CONCURRENT_LIMIT",
            message=message,
        )


class DemoRateLimitError(AppAPIError):
    """HTTP 429 error raised when per-IP hourly or daily demo session caps are reached."""

    def __init__(
        self,
        message: str = "Public voice demo session rate limit reached. Please try again later.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="DEMO_RATE_LIMIT_EXCEEDED",
            message=message,
        )


class DemoBudgetExceededError(AppAPIError):
    """HTTP 429 error raised when public demo daily audio, turn, or char budgets cap out."""

    def __init__(
        self,
        message: str = "Public voice demo daily usage budget has been reached.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="DEMO_BUDGET_EXCEEDED",
            message=message,
        )


class AgentDisabledError(AppAPIError):
    """HTTP 403 error raised when LangGraph agent endpoints are called while disabled."""

    def __init__(
        self,
        message: str = "LangGraph agent orchestration is disabled (set AGENT_ENGINE_ENABLED=true).",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="AGENT_DISABLED",
            message=message,
        )


class AgentConcurrencyError(AppAPIError):
    """HTTP 429 error raised when bounded concurrent agent executions cap out."""

    def __init__(
        self,
        message: str = "Too many concurrent agent workflow runs. Please retry shortly.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="AGENT_CONCURRENCY_LIMIT",
            message=message,
        )


class AgentTimeoutError(AppAPIError):
    """HTTP 504 error raised when an agent graph execution exceeds AGENT_TIMEOUT_SECONDS."""

    def __init__(
        self,
        message: str = "Agent workflow execution timed out before completing.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            code="AGENT_TIMEOUT",
            message=message,
        )


class AgentRecursionError(AppAPIError):
    """HTTP 422 error raised when a graph run reaches AGENT_MAX_GRAPH_STEPS safely."""

    def __init__(
        self,
        message: str = "Agent workflow reached its step safety limit cleanly.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="AGENT_STEP_LIMIT_EXCEEDED",
            message=message,
        )


class AgentUnauthorizedError(AppAPIError):
    """HTTP 401/403 error raised when caller attempts to access another session's run or thread."""

    def __init__(
        self,
        message: str = "You are not authorized to access this agent session or run.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="AGENT_SESSION_UNAUTHORIZED",
            message=message,
        )


class AgentRunNotFoundError(AppAPIError):
    """HTTP 404 error raised when an agent run or thread cannot be located in temporary store."""

    def __init__(
        self,
        message: str = "Agent run was not found or expired from temporary memory.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            code="AGENT_RUN_NOT_FOUND",
            message=message,
        )


class AgentExecutionError(AppAPIError):
    """HTTP 502 error raised for internal agent orchestration failures."""

    def __init__(
        self,
        message: str = "Agent orchestration encountered an error while processing your request.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="AGENT_EXECUTION_ERROR",
            message=message,
        )


class MemoryDisabledError(AppAPIError):
    """HTTP 403 error raised when memory subsystem endpoints are called while disabled."""

    def __init__(
        self,
        message: str = "Advanced conversation memory is disabled on this server.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="MEMORY_DISABLED",
            message=message,
        )


class MemorySessionNotFoundError(AppAPIError):
    """HTTP 404 error raised when requested session memory is missing or expired."""

    def __init__(
        self,
        message: str = "Session memory was not found or has already expired.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            code="MEMORY_SESSION_NOT_FOUND",
            message=message,
        )


class MemoryUnauthorizedError(AppAPIError):
    """HTTP 403 error raised for cross-session or restricted public-demo memory inspection."""

    def __init__(
        self,
        message: str = "Not authorized to inspect or mutate this session memory.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="MEMORY_SESSION_UNAUTHORIZED",
            message=message,
        )


class MemoryValidationError(AppAPIError):
    """HTTP 422 error raised when memory inputs fail sanitization or schema bounds."""

    def __init__(
        self,
        message: str = "Memory payload failed validation rules.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="MEMORY_VALIDATION_ERROR",
            message=message,
        )


def _resolve_request_id(request: Request) -> str:
    req_id = getattr(request.state, "request_id", None)
    if isinstance(req_id, str) and req_id:
        return req_id
    ctx_id = request_id_ctx.get()
    if ctx_id and ctx_id != "-":
        return ctx_id
    return str(uuid.uuid4())


def _error_response(
    *,
    status_code: int,
    code: str,
    message: str,
    request_id: str,
    details: list[dict[str, Any]] | None = None,
) -> JSONResponse:
    envelope = ErrorEnvelope(
        error=ErrorBody(
            code=code,
            message=message,
            request_id=request_id,
            details=details,
        )
    )
    return JSONResponse(
        status_code=status_code,
        content=envelope.model_dump(exclude_none=True),
        headers={"X-Request-ID": request_id},
    )


def register_exception_handlers(app: FastAPI, *, debug: bool) -> None:
    """Attach standardized JSON error handlers without leaking internal stack traces."""

    @app.exception_handler(AppAPIError)
    async def handle_app_api_error(request: Request, exc: AppAPIError) -> JSONResponse:
        return _error_response(
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            request_id=_resolve_request_id(request),
            details=exc.details,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details: list[dict[str, Any]] | None = None
        if debug:
            details = [
                {
                    "loc": [str(part) for part in err.get("loc", ())],
                    "msg": str(err.get("msg", "Invalid value")),
                    "type": str(err.get("type", "value_error")),
                }
                for err in exc.errors()
            ]
        return _error_response(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="VALIDATION_ERROR",
            message="Request validation failed",
            request_id=_resolve_request_id(request),
            details=details,
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        code_map = {
            status.HTTP_400_BAD_REQUEST: "BAD_REQUEST",
            status.HTTP_401_UNAUTHORIZED: "UNAUTHORIZED",
            status.HTTP_403_FORBIDDEN: "FORBIDDEN",
            status.HTTP_404_NOT_FOUND: "NOT_FOUND",
            status.HTTP_405_METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
            status.HTTP_409_CONFLICT: "CONFLICT",
        }
        code = code_map.get(exc.status_code, "HTTP_ERROR")
        message = str(exc.detail) if exc.detail else "Request could not be completed."
        return _error_response(
            status_code=exc.status_code,
            code=code,
            message=message,
            request_id=_resolve_request_id(request),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        req_id = _resolve_request_id(request)
        logger.error("Unhandled internal server error (%s)", type(exc).__name__)
        return _error_response(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            code="INTERNAL_SERVER_ERROR",
            message="An unexpected internal server error occurred.",
            request_id=req_id,
        )
