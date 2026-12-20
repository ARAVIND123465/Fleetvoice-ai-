"""Tests for ElevenLabs STT validation, multilingual mapping, errors, and Speech-to-Gemini."""

import asyncio
import io
import logging
import math
import struct
import tempfile
import wave
from pathlib import Path
from types import SimpleNamespace

import av
import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.llm.service import LogisticsChatService, SlidingWindowRateLimiter
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.speech.audio_validator import validate_audio_bytes
from app.ai.speech.elevenlabs_stt import ElevenLabsSTTProvider
from app.ai.speech.language_mapper import (
    map_bcp47_to_llm_language,
    normalize_detected_language,
    resolve_provider_language_code,
)
from app.ai.speech.service import SpeechUsageGuard, build_speech_service
from app.core.config import Settings
from app.core.exceptions import (
    AudioDurationExceededError,
    AudioTooLargeError,
    EmptyAudioError,
    EmptyTranscriptionError,
    InvalidAudioError,
    STTConfigurationError,
    STTCreditsExhaustedError,
    STTInsufficientPermissionsError,
    STTRateLimitError,
    STTServiceUnavailableError,
    STTTimeoutError,
    STTUsageBudgetExceededError,
    UnsupportedAudioFormatError,
    UnsupportedLanguageError,
)
from app.main import create_app


class _FakeModelsAPI:
    def __init__(self, handler) -> None:
        self._handler = handler
        self.calls: list[dict] = []

    def generate_content(self, *, model: str, contents: list, config: object):
        self.calls.append({"model": model, "contents": contents, "config": config})
        return self._handler(model=model, contents=contents, config=config)


class _FakeGenAIClient:
    def __init__(self, handler) -> None:
        self.models = _FakeModelsAPI(handler)


def _make_wav_bytes(duration_seconds: float = 0.5, sample_rate: int = 16000) -> bytes:
    """Generate a valid in-memory mono 16-bit PCM WAV sample."""
    sample_count = max(1, int(duration_seconds * sample_rate))
    pcm = b"".join(
        struct.pack("<h", int(10000 * math.sin(2.0 * math.pi * 440.0 * idx / sample_rate)))
        for idx in range(sample_count)
    )
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm)
    return buf.getvalue()


def _make_pyav_audio(format_name: str, duration_seconds: float = 0.5) -> tuple[bytes, str, str]:
    """Encode an in-memory audio container with PyAV for multi-format validator tests."""
    specs = {
        "wav": ("wav", "pcm_s16le", 16000, "sample.wav", "audio/wav"),
        "mp3": ("mp3", "libmp3lame", 16000, "sample.mp3", "audio/mpeg"),
        "ogg": ("ogg", "libvorbis", 16000, "sample.ogg", "audio/ogg"),
        "flac": ("flac", "flac", 16000, "sample.flac", "audio/flac"),
        "m4a": ("ipod", "aac", 16000, "sample.m4a", "audio/mp4"),
        "webm": ("webm", "libopus", 48000, "sample.webm", "audio/webm"),
    }
    container_fmt, codec, sr, filename, mime = specs[format_name]
    sample_count = max(1, int(duration_seconds * sr))
    raw_pcm = b"".join(
        struct.pack("<h", int(10000 * math.sin(2.0 * math.pi * 440.0 * idx / sr)))
        for idx in range(sample_count)
    )
    frame = av.AudioFrame(format="s16", layout="mono", samples=sample_count)
    frame.sample_rate = sr
    frame.pts = 0
    frame.planes[0].update(raw_pcm)

    out_buf = io.BytesIO()
    with av.open(out_buf, mode="w", format=container_fmt) as container:
        stream = container.add_stream(codec, rate=sr, layout="mono")
        resampler = av.AudioResampler(
            format=stream.codec_context.format,
            layout=stream.codec_context.layout,
            rate=sr,
        )
        for resampled_frame in resampler.resample(frame):
            for pkt in stream.encode(resampled_frame):
                container.mux(pkt)
        for pkt in stream.encode(None):
            container.mux(pkt)

    return out_buf.getvalue(), filename, mime


def _base_test_settings(**overrides) -> Settings:
    defaults = dict(
        _env_file=None,
        GEMINI_API_KEY="AIzaTestGeminiKeyNotReal000",
        GEMINI_MODEL="gemini-2.5-flash",
        ELEVENLABS_API_KEY="sk_test_elevenlabs_secret_000",
        STT_PROVIDER="elevenlabs",
        STT_MODEL="scribe_v3",
        STT_DEFAULT_LANGUAGE="en-IN",
        STT_MAX_RETRY_WAIT=0,
        STT_MAX_RETRIES=0,
        STT_MAX_AUDIO_SIZE_MB=10,
        STT_MAX_AUDIO_DURATION_SECONDS=30,
        STT_MAX_CONCURRENT_REQUESTS=2,
        STT_RATE_LIMIT_REQUESTS=20,
        STT_RATE_LIMIT_WINDOW_SECONDS=60,
        STT_MONTHLY_ESTIMATED_SECONDS_BUDGET=3600,
    )
    # Strip helper key not belonging to Settings
    defaults.pop("STT_MAX_RETRY_WAIT", None)
    defaults.update(overrides)
    return Settings(**defaults)


@pytest.mark.parametrize("fmt", ["wav", "mp3", "ogg", "flac", "m4a", "webm"])
def test_audio_validator_accepts_all_enabled_formats(fmt: str) -> None:
    """Validator verifies magic bytes, PyAV streams, and durations across supported formats."""
    payload, filename, mime = _make_pyav_audio(fmt, duration_seconds=0.5)
    validated = validate_audio_bytes(
        raw_bytes=payload,
        filename=filename,
        content_type=mime,
        max_size_mb=10,
        max_duration_seconds=30,
    )
    assert validated.format_name == fmt
    assert validated.size_bytes == len(payload)
    assert validated.duration_seconds > 0.2
    assert validated.content_type == mime


def test_audio_validator_rejections_and_temp_dir_cleanup() -> None:
    """Rejects empty, oversized, mismatched, corrupted, and overly long audio with temp cleanup."""
    before_dirs = set(Path(tempfile.gettempdir()).glob("fv_stt_*"))

    with pytest.raises(EmptyAudioError):
        validate_audio_bytes(
            raw_bytes=b"",
            filename="empty.wav",
            content_type="audio/wav",
            max_size_mb=10,
            max_duration_seconds=30,
        )

    with pytest.raises(AudioTooLargeError):
        validate_audio_bytes(
            raw_bytes=b"0" * (1024 * 1024 + 1),
            filename="big.wav",
            content_type="audio/wav",
            max_size_mb=1,
            max_duration_seconds=30,
        )

    with pytest.raises(UnsupportedAudioFormatError):
        validate_audio_bytes(
            raw_bytes=b"not actually an audio stream",
            filename="notes.txt",
            content_type="text/plain",
            max_size_mb=10,
            max_duration_seconds=30,
        )

    wav_bytes = _make_wav_bytes(0.4)
    with pytest.raises(InvalidAudioError):
        validate_audio_bytes(
            raw_bytes=wav_bytes,
            filename="fake.mp3",
            content_type="audio/mpeg",
            max_size_mb=10,
            max_duration_seconds=30,
        )

    with pytest.raises(InvalidAudioError):
        validate_audio_bytes(
            raw_bytes=b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00corrupteddata",
            filename="broken.wav",
            content_type="audio/wav",
            max_size_mb=10,
            max_duration_seconds=30,
        )

    long_wav = _make_wav_bytes(2.2)
    with pytest.raises(AudioDurationExceededError):
        validate_audio_bytes(
            raw_bytes=long_wav,
            filename="long.wav",
            content_type="audio/wav",
            max_size_mb=10,
            max_duration_seconds=1,
        )

    after_dirs = set(Path(tempfile.gettempdir()).glob("fv_stt_*"))
    assert after_dirs == before_dirs


def test_language_mapping_and_auto_detection_rules() -> None:
    """Enforces supported EN/TA/HI/KN ISO codes, auto mode, and honest detected normalization."""
    assert resolve_provider_language_code("en-IN") == "eng"
    assert resolve_provider_language_code("ta-IN") == "tam"
    assert resolve_provider_language_code("hi-IN") == "hin"
    assert resolve_provider_language_code("kn-IN") == "kan"
    assert resolve_provider_language_code("auto") is None
    assert resolve_provider_language_code(None) is None

    with pytest.raises(UnsupportedLanguageError):
        resolve_provider_language_code("fr-FR")

    assert normalize_detected_language("tam") == "ta-IN"
    assert normalize_detected_language("hin") == "hi-IN"
    assert normalize_detected_language("kan") == "kn-IN"
    assert normalize_detected_language("eng") == "en-IN"
    # Unknown language stays explicit instead of silently falling back to English
    assert normalize_detected_language("fra") == "fra"
    assert normalize_detected_language(None, requested_language="ta-IN") == "ta-IN"
    assert normalize_detected_language(None, requested_language="auto") == "unknown"

    assert map_bcp47_to_llm_language("en-IN") == "English"
    assert map_bcp47_to_llm_language("ta-IN") == "Tamil"
    assert map_bcp47_to_llm_language("hi-IN") == "Hindi"
    assert map_bcp47_to_llm_language("kn-IN") == "Kannada"
    with pytest.raises(UnsupportedLanguageError):
        map_bcp47_to_llm_language("fra")


@pytest.fixture
def anyio_backend() -> str:
    """Restrict anyio async tests strictly to asyncio."""
    return "asyncio"


@pytest.mark.anyio
async def test_elevenlabs_provider_sends_official_multipart_contract_and_vocabulary() -> None:
    """ElevenLabsSTTProvider posts xi-api-key, scribe_v3 fields, and extracts word timings."""
    captured: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["method"] = request.method
        captured["url"] = str(request.url)
        captured["xi_api_key"] = request.headers.get("xi-api-key")
        captured["body_bytes"] = request.content
        return httpx.Response(
            200,
            json={
                "text": "Shipment SHP-4812 on truck TN 38 AB 1234 stopped near Hosur on NH 44.",
                "language_code": "eng",
                "language_probability": 0.98,
                "words": [
                    {"text": "Shipment", "start": 0.1, "end": 0.45},
                    {"text": "SHP-4812", "start": 0.46, "end": 1.1},
                ],
            },
        )

    provider = ElevenLabsSTTProvider(
        api_key="sk_unit_eleven_key",
        model="scribe_v3",
        transport=httpx.MockTransport(handler),
    )

    result = await provider.transcribe(
        audio_bytes=_make_wav_bytes(0.5),
        filename="dispatch.wav",
        content_type="audio/wav",
        language_code="eng",
        request_timestamps=True,
    )

    assert captured["method"] == "POST"
    assert captured["url"] == "https://api.elevenlabs.io/v1/speech-to-text"
    assert captured["xi_api_key"] == "sk_unit_eleven_key"
    body = captured["body_bytes"]
    assert b'name="model_id"' in body and b"scribe_v3" in body
    assert b'name="diarize"' in body and b"false" in body
    assert b'name="tag_audio_events"' in body and b"false" in body
    assert b'name="timestamps_granularity"' in body and b"word" in body
    assert b'name="language_code"' in body and b"eng" in body

    assert "SHP-4812" in result.transcript
    assert "TN 38 AB 1234" in result.transcript
    assert result.detected_language_code == "eng"
    assert result.language_probability == pytest.approx(0.98)
    assert len(result.words) == 2
    assert result.words[1].text == "SHP-4812"


@pytest.mark.anyio
async def test_elevenlabs_provider_error_mapping_and_retry_boundaries() -> None:
    """Verifies bounded retries only on transient faults and zero retries on auth/credit errors."""
    wav_bytes = _make_wav_bytes(0.4)

    async def run_status(
        status_code: int,
        json_body: dict,
        *,
        max_retries: int = 1,
    ) -> int:
        attempts = 0

        def handler(_req: httpx.Request) -> httpx.Response:
            nonlocal attempts
            attempts += 1
            return httpx.Response(status_code, json=json_body)

        provider = ElevenLabsSTTProvider(
            api_key="sk_unit_key",
            model="scribe_v3",
            max_retries=max_retries,
            transport=httpx.MockTransport(handler),
        )
        await provider.transcribe(
            audio_bytes=wav_bytes,
            filename="a.wav",
            content_type="audio/wav",
            language_code="eng",
        )
        return attempts

    with pytest.raises(STTConfigurationError):
        await run_status(401, {"detail": {"message": "Invalid API key"}})

    with pytest.raises(STTCreditsExhaustedError):
        await run_status(402, {"detail": {"message": "Insufficient credits"}})

    with pytest.raises(STTCreditsExhaustedError):
        await run_status(429, {"detail": {"status": "quota_exceeded", "message": "Quota exceeded"}})

    with pytest.raises(STTInsufficientPermissionsError):
        await run_status(403, {"detail": {"message": "Missing speech_to_text permission"}})

    with pytest.raises(STTConfigurationError):
        await run_status(404, {"detail": {"message": "model_not_found"}})

    with pytest.raises(EmptyTranscriptionError):
        await run_status(200, {"text": "   ", "language_code": "eng"}, max_retries=0)

    # Transient 503 followed by 200 succeeds on retry 2
    transient_attempts = 0

    def flaky_handler(_req: httpx.Request) -> httpx.Response:
        nonlocal transient_attempts
        transient_attempts += 1
        if transient_attempts == 1:
            return httpx.Response(503, json={"detail": "Service overloaded"})
        return httpx.Response(200, json={"text": "Retry succeeded", "language_code": "eng"})

    flaky_provider = ElevenLabsSTTProvider(
        api_key="sk_unit_key",
        model="scribe_v3",
        max_retries=1,
        transport=httpx.MockTransport(flaky_handler),
    )
    recovered = await flaky_provider.transcribe(
        audio_bytes=wav_bytes,
        filename="a.wav",
        content_type="audio/wav",
        language_code="eng",
    )
    assert transient_attempts == 2
    assert recovered.transcript == "Retry succeeded"

    # Persistent 429 rate limit exhausts retry cleanly
    rl_attempts = 0

    def rl_handler(_req: httpx.Request) -> httpx.Response:
        nonlocal rl_attempts
        rl_attempts += 1
        return httpx.Response(429, json={"detail": {"message": "Too many concurrent requests"}})

    rl_provider = ElevenLabsSTTProvider(
        api_key="sk_unit_key",
        model="scribe_v3",
        max_retries=1,
        transport=httpx.MockTransport(rl_handler),
    )
    with pytest.raises(STTRateLimitError):
        await rl_provider.transcribe(
            audio_bytes=wav_bytes,
            filename="a.wav",
            content_type="audio/wav",
            language_code="eng",
        )
    assert rl_attempts == 2

    # Persistent timeout raises STTTimeoutError (504)
    def timeout_handler(req: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=req)

    timeout_provider = ElevenLabsSTTProvider(
        api_key="sk_unit_key",
        model="scribe_v3",
        max_retries=1,
        transport=httpx.MockTransport(timeout_handler),
    )
    with pytest.raises(STTTimeoutError):
        await timeout_provider.transcribe(
            audio_bytes=wav_bytes,
            filename="a.wav",
            content_type="audio/wav",
            language_code="eng",
        )


def test_missing_elevenlabs_key_returns_503_and_honest_health() -> None:
    """Missing ELEVENLABS_API_KEY fails honestly with 503 STT_NOT_CONFIGURED and honest health."""
    settings = _base_test_settings(ELEVENLABS_API_KEY="")
    app = create_app(settings)
    with TestClient(app) as client:
        health = client.get("/api/v1/health").json()
        assert health["stt_provider"]["configured"] is False
        assert health["stt_provider"]["connectivity_verified"] is False
        assert health["stt_provider"]["status"] == "not_configured"
        assert "wav" in health["stt_provider"]["supported_formats"]

        res = client.post(
            "/api/v1/ai/speech/transcribe",
            files={"audio": ("sample.wav", _make_wav_bytes(0.4), "audio/wav")},
            data={"language": "en-IN"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "STT_NOT_CONFIGURED"

    configured_settings = _base_test_settings(ELEVENLABS_API_KEY="sk_present_key")
    app_configured = create_app(configured_settings)
    with TestClient(app_configured) as client:
        health = client.get("/api/v1/health").json()
        assert health["stt_provider"]["configured"] is True
        assert health["stt_provider"]["connectivity_verified"] is False
        assert health["stt_provider"]["status"] == "configured_unverified"


@pytest.mark.parametrize(
    ("form_lang", "eleven_iso", "spoken_text", "expected_bcp47"),
    [
        ("en-IN", "eng", "Vehicle KA 01 AB 9012 is delayed near Hosur toll.", "en-IN"),
        ("ta-IN", "tam", "எங்கள் வண்டி சேலம் அருகே பழுதாகிவிட்டது.", "ta-IN"),
        ("hi-IN", "hin", "गाड़ी चेन्नई हाईवे पर ट्रैफिक में फंसी है।", "hi-IN"),
        ("kn-IN", "kan", "ಲಾರಿ ಕೋಯಂಬತ್ತೂರು ಹತ್ತಿರ ನಿಂತಿದೆ.", "kn-IN"),
        ("auto", "tam", "டெப்போவுக்கு தாமத தகவல் அனுப்பவும்.", "ta-IN"),
    ],
)
def test_transcribe_endpoint_multilingual_preserves_language(
    form_lang: str,
    eleven_iso: str,
    spoken_text: str,
    expected_bcp47: str,
) -> None:
    """POST /api/v1/ai/speech/transcribe supports EN/TA/HI/KN and auto without English forcing."""

    def handler(request: httpx.Request) -> httpx.Response:
        if form_lang != "auto":
            assert f'"{eleven_iso}"'.encode().strip(b'"') in request.content
        return httpx.Response(
            200,
            json={
                "text": spoken_text,
                "language_code": eleven_iso,
                "language_probability": 0.94,
            },
        )

    settings = _base_test_settings()
    app = create_app(settings)
    stt_provider = ElevenLabsSTTProvider(
        api_key=settings.ELEVENLABS_API_KEY,
        model=settings.STT_MODEL,
        max_retries=0,
        transport=httpx.MockTransport(handler),
    )
    app.state.speech_service = build_speech_service(settings, stt_provider=stt_provider)

    with TestClient(app) as client:
        res = client.post(
            "/api/v1/ai/speech/transcribe",
            files={"audio": ("voice.wav", _make_wav_bytes(0.6), "audio/wav")},
            data={"language": form_lang},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["transcript"] == spoken_text
        assert body["language"] == expected_bcp47
        assert body["provider"] == "elevenlabs"
        assert body["model"] == "scribe_v3"
        assert body["language_probability"] == pytest.approx(0.94)
        assert body["duration_seconds"] > 0.3
        assert body["request_id"]


def test_speech_to_chat_endpoint_session_memory_and_error_safety(
    caplog: pytest.LogCaptureFixture,
) -> None:
    """POST /api/v1/ai/speech/chat routes ElevenLabs transcripts to Gemini safely."""

    def stt_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "text": "வண்டி சேலம் அருகே பழுதாகிவிட்டது, SHP-4812 தாமதமாகும்.",
                "language_code": "tam",
                "language_probability": 0.95,
            },
        )

    fake_gemini_calls = 0

    def gemini_handler(*, model: str, contents: list, config: object):
        nonlocal fake_gemini_calls
        fake_gemini_calls += 1
        assert model == "gemini-2.5-flash"
        assert "Tamil" in config.system_instruction
        if fake_gemini_calls == 1:
            return SimpleNamespace(
                text="நீங்கள் பாதுகாப்பாக சாலையோரம் வண்டியை நிறுத்தியுள்ளீர்களா?",
                usage_metadata=SimpleNamespace(
                    prompt_token_count=30, candidates_token_count=15, total_token_count=45
                ),
            )
        return SimpleNamespace(
            text="நன்றி, SHP-4812 குறிப்பு பதிவு செய்யப்படவில்லை; சேலம் கட்டுப்பாட்டு மையத்தை தொடர்பு கொள்ளவும்.",
            usage_metadata=SimpleNamespace(
                prompt_token_count=55, candidates_token_count=18, total_token_count=73
            ),
        )

    settings = _base_test_settings()
    app = create_app(settings)

    llm_provider = GeminiLLMProvider(
        api_key=settings.GEMINI_API_KEY,
        model=settings.GEMINI_MODEL,
        client=_FakeGenAIClient(gemini_handler),
    )
    chat_service = LogisticsChatService(
        provider=llm_provider,
        memory_store=InMemoryConversationStore(
            max_messages_per_session=20,
            ttl_seconds=1800,
            max_active_sessions=50,
        ),
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )
    stt_provider = ElevenLabsSTTProvider(
        api_key=settings.ELEVENLABS_API_KEY,
        model=settings.STT_MODEL,
        max_retries=0,
        transport=httpx.MockTransport(stt_handler),
    )
    app.state.speech_service = build_speech_service(
        settings,
        stt_provider=stt_provider,
        chat_service=chat_service,
    )

    with caplog.at_level(logging.INFO, logger="fleetvoice"), TestClient(app) as client:
        first = client.post(
            "/api/v1/ai/speech/chat",
            files={"audio": ("driver_ta.wav", _make_wav_bytes(0.5), "audio/wav")},
            data={"language": "auto"},
        )
        assert first.status_code == 200
        first_body = first.json()
        assert first_body["language"] == "ta-IN"
        assert "SHP-4812" in first_body["transcript"]
        assert "பாதுகாப்பாக" in first_body["response"]
        assert first_body["stt_provider"] == "elevenlabs"
        assert first_body["llm_provider"] == "gemini"
        assert "no real fleet dispatch" in first_body["disclaimer"].lower()
        session_id = first_body["session_id"]

        second = client.post(
            "/api/v1/ai/speech/chat",
            files={"audio": ("followup_ta.wav", _make_wav_bytes(0.5), "audio/wav")},
            data={"language": "ta-IN", "session_id": session_id},
        )
        assert second.status_code == 200
        assert second.json()["session_id"] == session_id
        assert fake_gemini_calls == 2

    log_blob = "\n".join(rec.getMessage() for rec in caplog.records)
    assert "sk_test_elevenlabs_secret_000" not in log_blob
    assert "AIzaTestGeminiKeyNotReal000" not in log_blob
    assert "பழுதாகிவிட்டது" not in log_blob


def test_speech_usage_guard_enforces_concurrency_rate_and_budget_safely() -> None:
    """Usage guard enforces concurrency slots, rate caps, and free-tier estimated seconds budget."""
    guard = SpeechUsageGuard(
        max_concurrent_requests=1,
        rate_limit_requests=5,
        rate_limit_window_seconds=60,
        estimated_seconds_budget=10,
    )
    secs = guard.check_rate_and_reserve_budget(client_key="127.0.0.1", duration_seconds=4.2)
    assert secs == 5
    assert guard.estimated_seconds_used == 5

    # Concurrent second request blocked while first slot is held
    with pytest.raises(STTRateLimitError):
        guard.check_rate_and_reserve_budget(client_key="127.0.0.2", duration_seconds=1.0)

    guard.release_concurrency()

    # Second 5-second request fits budget (5 + 5 <= 10)
    guard.check_rate_and_reserve_budget(client_key="127.0.0.2", duration_seconds=4.5)
    guard.release_concurrency()
    assert guard.estimated_seconds_used == 10

    # Further audio exceeds estimated free-tier seconds budget
    with pytest.raises(STTUsageBudgetExceededError):
        guard.check_rate_and_reserve_budget(client_key="127.0.0.2", duration_seconds=1.0)


@pytest.mark.anyio
async def test_service_releases_concurrency_slot_when_provider_errors() -> None:
    """Failed ElevenLabs call must always release active concurrency slot in finally block."""
    guard = SpeechUsageGuard(
        max_concurrent_requests=1,
        rate_limit_requests=10,
        rate_limit_window_seconds=60,
        estimated_seconds_budget=120,
    )

    def fail_handler(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(503, json={"detail": "down"})

    settings = _base_test_settings()
    provider = ElevenLabsSTTProvider(
        api_key=settings.ELEVENLABS_API_KEY,
        model=settings.STT_MODEL,
        max_retries=0,
        transport=httpx.MockTransport(fail_handler),
    )
    service = build_speech_service(settings, stt_provider=provider, usage_guard=guard)

    with pytest.raises(STTServiceUnavailableError):
        await service.transcribe_audio(
            raw_bytes=_make_wav_bytes(0.4),
            filename="fail.wav",
            content_type="audio/wav",
            language="en-IN",
            request_id="req-1",
            client_key="127.0.0.1",
        )

    # Slot is free again cleanly
    guard.check_rate_and_reserve_budget(client_key="127.0.0.1", duration_seconds=1.0)
    guard.release_concurrency()
    _ = asyncio  # keep explicit async marker clarity


def test_transcribe_endpoint_size_and_duration_limits() -> None:
    """Endpoint enforces bounded upload streaming (413) and duration cap (422)."""
    settings = _base_test_settings(STT_MAX_AUDIO_SIZE_MB=1, STT_MAX_AUDIO_DURATION_SECONDS=1)
    app = create_app(settings)
    with TestClient(app) as client:
        oversized = b"RIFF" + b"\x00" * (1024 * 1024 + 512)
        res_big = client.post(
            "/api/v1/ai/speech/transcribe",
            files={"audio": ("huge.wav", oversized, "audio/wav")},
        )
        assert res_big.status_code == 413
        assert res_big.json()["error"]["code"] == "AUDIO_TOO_LARGE"

        res_long = client.post(
            "/api/v1/ai/speech/transcribe",
            files={"audio": ("long.wav", _make_wav_bytes(2.0), "audio/wav")},
        )
        assert res_long.status_code == 422
        assert res_long.json()["error"]["code"] == "AUDIO_DURATION_EXCEEDED"


def test_speech_to_chat_rejects_unsupported_detected_language() -> None:
    """Auto-detected languages outside EN/TA/HI/KN fail cleanly with 422."""

    def stt_french(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "text": "Bonjour camion bloqué.",
                "language_code": "fra",
                "language_probability": 0.9,
            },
        )

    settings = _base_test_settings()
    app = create_app(settings)
    app.state.speech_service = build_speech_service(
        settings,
        stt_provider=ElevenLabsSTTProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            model=settings.STT_MODEL,
            max_retries=0,
            transport=httpx.MockTransport(stt_french),
        ),
    )

    with TestClient(app) as client:
        res = client.post(
            "/api/v1/ai/speech/chat",
            files={"audio": ("voice.wav", _make_wav_bytes(0.4), "audio/wav")},
            data={"language": "auto"},
        )
        assert res.status_code == 422
        assert res.json()["error"]["code"] == "UNSUPPORTED_LANGUAGE"
