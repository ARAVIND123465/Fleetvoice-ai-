"""Multipart Speech-to-Text and Speech-to-Gemini API endpoints."""

from fastapi import APIRouter, Depends, File, Form, Request, Response, UploadFile

from app.ai.speech.pipeline import VoiceConversationPipeline, get_voice_pipeline
from app.ai.speech.service import (
    SpeechToTextService,
    TextToSpeechService,
    get_speech_service,
    get_tts_service,
)
from app.core.config import Settings, get_settings
from app.core.exceptions import AudioTooLargeError
from app.core.logging import request_id_ctx
from app.schemas.common import ErrorEnvelope
from app.schemas.speech import (
    SpeechChatResponse,
    TranscriptionResponse,
    TTSSynthesizeRequest,
    VoiceConversationResponse,
    VoicesListResponse,
)

router = APIRouter(prefix="/ai/speech", tags=["AI Speech"])

_CHUNK_SIZE = 64 * 1024


async def _read_upload_bounded(upload: UploadFile, max_size_mb: int) -> bytes:
    """Read uploaded multipart audio in chunks while rejecting oversized streams early."""
    max_bytes = max_size_mb * 1024 * 1024
    chunks: list[bytes] = []
    total = 0

    try:
        while True:
            chunk = await upload.read(_CHUNK_SIZE)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                raise AudioTooLargeError(max_size_mb)
            chunks.append(chunk)
        return b"".join(chunks)
    finally:
        await upload.close()


def _resolve_request_id(request: Request) -> str:
    req_id = getattr(request.state, "request_id", None)
    if isinstance(req_id, str) and req_id:
        return req_id
    return request_id_ctx.get()


def _resolve_settings(request: Request) -> Settings:
    app_settings = getattr(request.app.state, "settings", None)
    return app_settings if isinstance(app_settings, Settings) else get_settings()


@router.post(
    "/transcribe",
    response_model=TranscriptionResponse,
    summary="Transcribe audio to text using ElevenLabs Scribe",
    responses={
        400: {"model": ErrorEnvelope, "description": "Empty or corrupted audio"},
        402: {"model": ErrorEnvelope, "description": "STT provider credits exhausted"},
        403: {"model": ErrorEnvelope, "description": "Insufficient STT credentials permissions"},
        413: {"model": ErrorEnvelope, "description": "Uploaded audio exceeds maximum size"},
        415: {"model": ErrorEnvelope, "description": "Unsupported audio format"},
        422: {
            "model": ErrorEnvelope,
            "description": "Duration exceeded, unsupported language, or empty speech",
        },
        429: {
            "model": ErrorEnvelope,
            "description": "Rate, concurrency, or usage budget limit exceeded",
        },
        503: {"model": ErrorEnvelope, "description": "ElevenLabs credentials or model unavailable"},
        504: {"model": ErrorEnvelope, "description": "ElevenLabs API timeout"},
    },
)
async def post_speech_transcribe(
    request: Request,
    audio: UploadFile = File(...),  # noqa: B008
    language: str | None = Form(default=None),  # noqa: B008
    include_timestamps: bool = Form(default=False),  # noqa: B008
    speech_service: SpeechToTextService = Depends(get_speech_service),  # noqa: B008
) -> TranscriptionResponse:
    """Validate uploaded audio and convert spoken English, Tamil, Hindi, or Kannada to text."""
    settings = _resolve_settings(request)
    raw_bytes = await _read_upload_bounded(audio, settings.STT_MAX_AUDIO_SIZE_MB)
    client_host = request.client.host if request.client else "unknown"

    return await speech_service.transcribe_audio(
        raw_bytes=raw_bytes,
        filename=audio.filename,
        content_type=audio.content_type,
        language=language,
        request_id=_resolve_request_id(request),
        client_key=client_host,
        request_timestamps=include_timestamps,
    )


@router.post(
    "/chat",
    response_model=SpeechChatResponse,
    summary="Transcribe voice message with ElevenLabs and respond with Gemini",
    responses={
        400: {"model": ErrorEnvelope, "description": "Empty or corrupted audio"},
        402: {"model": ErrorEnvelope, "description": "STT credits exhausted"},
        413: {"model": ErrorEnvelope, "description": "Uploaded audio exceeds maximum size"},
        415: {"model": ErrorEnvelope, "description": "Unsupported audio format"},
        422: {"model": ErrorEnvelope, "description": "Validation, duration, or language error"},
        429: {"model": ErrorEnvelope, "description": "Rate, concurrency, or budget limit exceeded"},
        502: {"model": ErrorEnvelope, "description": "Upstream STT or LLM failure"},
        503: {"model": ErrorEnvelope, "description": "STT or LLM provider not configured"},
        504: {"model": ErrorEnvelope, "description": "STT or LLM timeout"},
    },
)
async def post_speech_chat(
    request: Request,
    audio: UploadFile = File(...),  # noqa: B008
    language: str | None = Form(default=None),  # noqa: B008
    session_id: str | None = Form(default=None),  # noqa: B008
    speech_service: SpeechToTextService = Depends(get_speech_service),  # noqa: B008
) -> SpeechChatResponse:
    """Validate audio, transcribe with ElevenLabs Scribe, and forward to Gemini engine."""
    settings = _resolve_settings(request)
    raw_bytes = await _read_upload_bounded(audio, settings.STT_MAX_AUDIO_SIZE_MB)
    client_host = request.client.host if request.client else "unknown"

    return await speech_service.speech_to_chat(
        raw_bytes=raw_bytes,
        filename=audio.filename,
        content_type=audio.content_type,
        language=language,
        session_id=session_id,
        request_id=_resolve_request_id(request),
        client_key=client_host,
    )


@router.get(
    "/voices",
    response_model=VoicesListResponse,
    summary="List approved application Text-to-Speech voice profiles",
)
async def get_speech_voices(
    refresh: bool = False,
    tts_service: TextToSpeechService = Depends(get_tts_service),  # noqa: B008
) -> VoicesListResponse:
    """Return curated voice profiles and cached account availability without leaking IDs."""
    return await tts_service.list_voices(refresh=refresh)


@router.post(
    "/synthesize",
    summary="Synthesize text into audio using ElevenLabs Text-to-Speech",
    response_class=Response,
    responses={
        200: {"content": {"audio/mpeg": {}}, "description": "Generated audio bytes"},
        400: {"model": ErrorEnvelope, "description": "Empty or invalid text input"},
        402: {"model": ErrorEnvelope, "description": "TTS credits exhausted"},
        403: {"model": ErrorEnvelope, "description": "Insufficient TTS credentials permissions"},
        404: {"model": ErrorEnvelope, "description": "Voice profile not found"},
        422: {
            "model": ErrorEnvelope,
            "description": "Text too long or unsupported language/format",
        },
        429: {"model": ErrorEnvelope, "description": "Rate, concurrency, or daily budget exceeded"},
        502: {"model": ErrorEnvelope, "description": "Upstream TTS or audio validation error"},
        503: {
            "model": ErrorEnvelope,
            "description": "ElevenLabs credentials, voice, or model unavailable",
        },
        504: {"model": ErrorEnvelope, "description": "ElevenLabs TTS request timed out"},
    },
)
async def post_speech_synthesize(
    request: Request,
    payload: TTSSynthesizeRequest,
    tts_service: TextToSpeechService = Depends(get_tts_service),  # noqa: B008
) -> Response:
    """Normalize text and return synthesized audio bytes with safe metadata headers."""
    req_id = _resolve_request_id(request)
    client_host = request.client.host if request.client else "unknown"
    result = await tts_service.synthesize_speech(
        raw_text=payload.text,
        language=payload.language,
        voice_profile=payload.voice_profile,
        client_key=client_host,
    )
    return Response(
        content=result.audio_bytes,
        media_type=result.content_type,
        headers={
            "X-Request-ID": req_id,
            "X-Audio-Format": result.output_format,
            "X-Audio-Bytes": str(result.size_bytes),
            "X-TTS-Provider": result.provider,
            "X-TTS-Model": result.model,
            "X-TTS-Voice-Profile": result.profile_id,
            "X-TTS-Latency-Ms": str(result.latency_ms),
            "X-TTS-Character-Count": str(result.character_count),
            "X-TTS-Estimated-Credits": str(result.estimated_credits),
            "Cache-Control": "no-store",
        },
    )


@router.post(
    "/converse",
    response_model=VoiceConversationResponse,
    summary="Complete Audio -> STT -> Gemini LLM -> TTS voice conversation turn",
    responses={
        400: {"model": ErrorEnvelope, "description": "Empty or corrupted input audio"},
        413: {"model": ErrorEnvelope, "description": "Uploaded audio exceeds size cap"},
        415: {"model": ErrorEnvelope, "description": "Unsupported input audio format"},
        422: {"model": ErrorEnvelope, "description": "Unsupported language or empty speech"},
        429: {"model": ErrorEnvelope, "description": "STT or LLM rate/budget limit exceeded"},
        502: {"model": ErrorEnvelope, "description": "Upstream STT or LLM failure"},
        503: {"model": ErrorEnvelope, "description": "STT or LLM provider not configured"},
        504: {"model": ErrorEnvelope, "description": "STT or LLM provider timed out"},
    },
)
async def post_speech_converse(
    request: Request,
    audio: UploadFile = File(...),  # noqa: B008
    language: str | None = Form(default=None),  # noqa: B008
    session_id: str | None = Form(default=None),  # noqa: B008
    voice_profile: str | None = Form(default=None),  # noqa: B008
    pipeline: VoiceConversationPipeline = Depends(get_voice_pipeline),  # noqa: B008
) -> VoiceConversationResponse:
    """Run full audio -> transcript -> Gemini -> audio turn with safe text fallback."""
    settings = _resolve_settings(request)
    raw_bytes = await _read_upload_bounded(audio, settings.STT_MAX_AUDIO_SIZE_MB)
    client_host = request.client.host if request.client else "unknown"

    return await pipeline.converse(
        raw_bytes=raw_bytes,
        filename=audio.filename,
        content_type=audio.content_type,
        language=language,
        session_id=session_id,
        voice_profile=voice_profile,
        request_id=_resolve_request_id(request),
        client_key=client_host,
    )
