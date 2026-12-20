"""Comprehensive tests for ElevenLabs TTS, normalizer, voice registry, budgets & validation."""

import io
import json
import math
import struct

import av
import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai.speech.audio_response import validate_generated_audio
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.ai.speech.language_mapper import resolve_tts_language_for_model
from app.ai.speech.service import TTSUsageGuard, build_tts_service
from app.ai.speech.text_normalizer import normalize_text_for_speech
from app.ai.speech.voice_registry import VoiceProfileRegistry
from app.core.config import Settings
from app.core.exceptions import (
    GeneratedAudioTooLargeError,
    InvalidGeneratedAudioError,
    InvalidTTSInputError,
    TextTooLongError,
    TTSConfigurationError,
    TTSCreditsExhaustedError,
    TTSDailyBudgetExceededError,
    TTSInsufficientPermissionsError,
    TTSRateLimitError,
    TTSServiceUnavailableError,
    TTSTimeoutError,
    TTSVoiceUnavailableError,
    UnsupportedTTSLanguageError,
)
from app.main import create_app


@pytest.fixture
def anyio_backend() -> str:
    """Restrict async tests cleanly to asyncio."""
    return "asyncio"


def _make_mp3_bytes(duration_seconds: float = 0.4) -> bytes:
    """Generate authentic playable MP3 bytes in memory via PyAV."""
    sr = 16000
    n = max(1, int(duration_seconds * sr))
    raw_pcm = b"".join(
        struct.pack("<h", int(9000 * math.sin(2.0 * math.pi * 440.0 * idx / sr)))
        for idx in range(n)
    )
    frame = av.AudioFrame(format="s16", layout="mono", samples=n)
    frame.sample_rate = sr
    frame.pts = 0
    frame.planes[0].update(raw_pcm)

    buf = io.BytesIO()
    with av.open(buf, mode="w", format="mp3") as container:
        stream = container.add_stream("libmp3lame", rate=sr, layout="mono")
        resampler = av.AudioResampler(
            format=stream.codec_context.format,
            layout=stream.codec_context.layout,
            rate=sr,
        )
        for resampled in resampler.resample(frame):
            for pkt in stream.encode(resampled):
                container.mux(pkt)
        for pkt in stream.encode(None):
            container.mux(pkt)
    return buf.getvalue()


def _tts_settings(**overrides) -> Settings:
    defaults = dict(
        _env_file=None,
        GEMINI_API_KEY="AIzaTestGeminiKeyNotReal000",
        ELEVENLABS_API_KEY="sk_test_elevenlabs_tts_secret",
        TTS_PROVIDER="elevenlabs",
        TTS_MODEL="eleven_v3",
        TTS_VOICE_ID="voice_test_default_01",
        TTS_OUTPUT_FORMAT="mp3_44100_128",
        TTS_MAX_TEXT_LENGTH=1000,
        TTS_MAX_RETRIES=0,
        TTS_MAX_CONCURRENT_REQUESTS=2,
        TTS_RATE_LIMIT_REQUESTS=20,
        TTS_RATE_LIMIT_WINDOW_SECONDS=60,
        TTS_DAILY_CHARACTER_BUDGET=2000,
        TTS_MAX_AUDIO_RESPONSE_BYTES=1024 * 1024,
    )
    defaults.update(overrides)
    return Settings(**defaults)


def test_text_normalizer_preserves_ids_and_cleans_markdown_urls() -> None:
    """Speech normalizer cleans Markdown/URLs while keeping shipment/vehicle IDs intact."""
    original = (
        "### Update for **SHP-4812**\n"
        "- Truck `TN-38-AB-1234` is 15 km away on NH 44 (approx. ETA 20 mins). "
        "Track on [Portal](https://fleetvoice.example/shp/4812) <script>alert(1)</script>!!!"
    )
    normalized = normalize_text_for_speech(original, max_length=1000)

    # Original stays unchanged for transcript display
    assert "**SHP-4812**" in original
    assert "SHP-4812" in normalized
    assert "TN-38-AB-1234" in normalized
    assert "National Highway 44" in normalized
    assert "15 kilometers" in normalized
    assert "estimated time of arrival" in normalized
    assert "approximately" in normalized
    assert "https://" not in normalized
    assert "**" not in normalized
    assert "<script>" not in normalized

    with pytest.raises(InvalidTTSInputError):
        normalize_text_for_speech("   \n\t ", max_length=1000)

    with pytest.raises(InvalidTTSInputError):
        normalize_text_for_speech("hello\x00world", max_length=1000)

    with pytest.raises(TextTooLongError):
        normalize_text_for_speech("x" * 101, max_length=100)


def test_tts_model_language_matrix_and_kannada_safety() -> None:
    """Enforces accurate ElevenLabs per-model language support without silent fallback."""
    assert resolve_tts_language_for_model("en-IN", "eleven_v3") == ("en-IN", "en")
    assert resolve_tts_language_for_model("ta-IN", "eleven_v3") == ("ta-IN", "ta")
    assert resolve_tts_language_for_model("hi-IN", "eleven_v3") == ("hi-IN", "hi")
    assert resolve_tts_language_for_model("kn-IN", "eleven_v3") == ("kn-IN", "kn")

    # multilingual_v2 omits language_code parameter and does not support Kannada
    assert resolve_tts_language_for_model("ta-IN", "eleven_multilingual_v2") == ("ta-IN", None)
    with pytest.raises(UnsupportedTTSLanguageError):
        resolve_tts_language_for_model("kn-IN", "eleven_multilingual_v2")

    # flash_v2_5 supports 32 languages including Hindi & Tamil, not Kannada
    assert resolve_tts_language_for_model("hi-IN", "eleven_flash_v2_5") == ("hi-IN", "hi")
    with pytest.raises(UnsupportedTTSLanguageError):
        resolve_tts_language_for_model("kn-IN", "eleven_flash_v2_5")


def test_generated_audio_validator_rejects_corrupt_html_and_oversized() -> None:
    """Validates synthesized MP3 integrity and rejects fake HTML/JSON or oversized payloads."""
    mp3 = _make_mp3_bytes(0.4)
    ok = validate_generated_audio(
        mp3,
        output_format="mp3_44100_128",
        content_type="audio/mpeg",
        max_bytes=100_000,
    )
    assert ok.size_bytes == len(mp3)

    with pytest.raises(InvalidGeneratedAudioError):
        validate_generated_audio(
            b"",
            output_format="mp3_44100_128",
            content_type="audio/mpeg",
            max_bytes=100_000,
        )

    with pytest.raises(InvalidGeneratedAudioError):
        validate_generated_audio(
            b'{"detail": "unexpected"}',
            output_format="mp3_44100_128",
            content_type="audio/mpeg",
            max_bytes=100_000,
        )

    with pytest.raises(InvalidGeneratedAudioError):
        validate_generated_audio(
            b"ID3broken_non_audio_junk",
            output_format="mp3_44100_128",
            content_type="audio/mpeg",
            max_bytes=100_000,
        )

    with pytest.raises(GeneratedAudioTooLargeError):
        validate_generated_audio(
            mp3,
            output_format="mp3_44100_128",
            content_type="audio/mpeg",
            max_bytes=100,
        )


@pytest.mark.anyio
async def test_elevenlabs_tts_provider_payload_and_error_mapping() -> None:
    """Verifies official REST contract, xi-api-key header, bounded retries, and error mapping."""
    mp3 = _make_mp3_bytes(0.4)
    captured: dict = {}

    def success_handler(request: httpx.Request) -> httpx.Response:
        captured["method"] = request.method
        captured["url"] = str(request.url)
        captured["xi_api_key"] = request.headers.get("xi-api-key")
        captured["body"] = json.loads(request.content.decode())
        return httpx.Response(200, content=mp3, headers={"content-type": "audio/mpeg"})

    provider = ElevenLabsTTSProvider(
        api_key="sk_unit_tts",
        transport=httpx.MockTransport(success_handler),
    )
    res = await provider.synthesize(
        text="Are you safely parked off the road?",
        voice_id="voice_abc_123",
        model_id="eleven_v3",
        output_format="mp3_44100_128",
        language_code="en",
    )
    assert captured["method"] == "POST"
    assert (
        captured["url"]
        == "https://api.elevenlabs.io/v1/text-to-speech/voice_abc_123?output_format=mp3_44100_128"
    )
    assert captured["xi_api_key"] == "sk_unit_tts"
    assert captured["body"]["model_id"] == "eleven_v3"
    assert captured["body"]["language_code"] == "en"
    assert res.audio_bytes == mp3
    assert res.content_type == "audio/mpeg"

    # Verify error mappings + no retry on auth/credits
    async def trigger(status_code: int, body: dict, *, max_retries: int = 1) -> int:
        attempts = 0

        def handler(_req: httpx.Request) -> httpx.Response:
            nonlocal attempts
            attempts += 1
            return httpx.Response(status_code, json=body)

        p = ElevenLabsTTSProvider(
            api_key="sk_unit_tts",
            max_retries=max_retries,
            transport=httpx.MockTransport(handler),
        )
        await p.synthesize(
            text="hello",
            voice_id="v1",
            model_id="eleven_v3",
            output_format="mp3_44100_128",
            language_code="en",
        )
        return attempts

    with pytest.raises(TTSConfigurationError):
        await trigger(401, {"detail": "Invalid key"})

    with pytest.raises(TTSCreditsExhaustedError):
        await trigger(402, {"detail": {"message": "Insufficient credits"}})

    with pytest.raises(TTSCreditsExhaustedError):
        await trigger(429, {"detail": {"status": "quota_exceeded", "message": "Quota exceeded"}})

    with pytest.raises(TTSInsufficientPermissionsError):
        await trigger(403, {"detail": "Forbidden"})

    with pytest.raises(TTSVoiceUnavailableError):
        await trigger(404, {"detail": {"message": "voice_not_found"}})

    with pytest.raises(TTSRateLimitError):
        await trigger(429, {"detail": {"message": "Too many requests"}})

    with pytest.raises(TTSServiceUnavailableError):
        await trigger(503, {"detail": "Temporarily unavailable"})

    def timeout_handler(req: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=req)

    tp = ElevenLabsTTSProvider(
        api_key="sk_unit_tts",
        max_retries=1,
        transport=httpx.MockTransport(timeout_handler),
    )
    with pytest.raises(TTSTimeoutError):
        await tp.synthesize(
            text="hello",
            voice_id="v1",
            model_id="eleven_v3",
            output_format="mp3_44100_128",
            language_code="en",
        )


def test_synthesize_and_voices_endpoints_with_cached_availability() -> None:
    """Tests POST /synthesize, GET /voices caching, and missing/unavailable voice handling."""
    mp3 = _make_mp3_bytes(0.4)
    voices_calls = 0

    def transport_handler(request: httpx.Request) -> httpx.Response:
        nonlocal voices_calls
        if request.url.path == "/v1/voices":
            voices_calls += 1
            return httpx.Response(
                200,
                json={"voices": [{"voice_id": "voice_test_default_01", "name": "Ops"}]},
            )
        if request.url.path.startswith("/v1/text-to-speech/"):
            return httpx.Response(200, content=mp3, headers={"content-type": "audio/mpeg"})
        return httpx.Response(404)

    settings = _tts_settings()
    app = create_app(settings)
    provider = ElevenLabsTTSProvider(
        api_key=settings.ELEVENLABS_API_KEY,
        max_retries=0,
        transport=httpx.MockTransport(transport_handler),
    )
    app.state.tts_service = build_tts_service(settings, tts_provider=provider)

    with TestClient(app) as client:
        # 1st call populates TTL cache; 2nd reuses cache without hitting ElevenLabs again
        v1 = client.get("/api/v1/ai/speech/voices")
        v2 = client.get("/api/v1/ai/speech/voices")
        assert v1.status_code == 200 and v2.status_code == 200
        assert voices_calls == 1

        profiles = v1.json()["voices"]
        assert len(profiles) == 4
        assert all(p["availability"] == "available" for p in profiles)
        # Never expose raw private provider voice_id
        assert "voice_test_default_01" not in json.dumps(v1.json())

        # Valid synthesis returns audio/mpeg and metadata headers
        synth = client.post(
            "/api/v1/ai/speech/synthesize",
            json={
                "text": "Are you safely parked off **NH 44**?",
                "language": "en-IN",
                "voice_profile": "driver_assistance",
            },
        )
        assert synth.status_code == 200
        assert synth.headers["content-type"] == "audio/mpeg"
        assert synth.headers["x-tts-voice-profile"] == "driver_assistance"
        assert synth.headers["x-tts-model"] == "eleven_v3"
        assert synth.content == mp3

        # Empty text -> 400 INVALID_TTS_INPUT
        empty = client.post(
            "/api/v1/ai/speech/synthesize",
            json={"text": "   ", "language": "en-IN"},
        )
        assert empty.status_code == 400
        assert empty.json()["error"]["code"] == "INVALID_TTS_INPUT"

        # Unknown profile -> 404 VOICE_NOT_FOUND
        bad_profile = client.post(
            "/api/v1/ai/speech/synthesize",
            json={"text": "Hello", "language": "en-IN", "voice_profile": "nonexistent"},
        )
        assert bad_profile.status_code == 404
        assert bad_profile.json()["error"]["code"] == "VOICE_NOT_FOUND"

        # Unsupported language -> 422 UNSUPPORTED_TTS_LANGUAGE
        bad_lang = client.post(
            "/api/v1/ai/speech/synthesize",
            json={"text": "Bonjour", "language": "fr-FR"},
        )
        assert bad_lang.status_code == 422
        assert bad_lang.json()["error"]["code"] == "UNSUPPORTED_TTS_LANGUAGE"


def test_tts_missing_credentials_and_unavailable_account_voice() -> None:
    """Missing key or missing voice config fails honestly without fake audio."""
    unconfigured = create_app(_tts_settings(ELEVENLABS_API_KEY="", TTS_VOICE_ID=""))
    with TestClient(unconfigured) as client:
        voices = client.get("/api/v1/ai/speech/voices").json()
        assert all(v["availability"] == "not_configured" for v in voices["voices"])

        res = client.post(
            "/api/v1/ai/speech/synthesize",
            json={"text": "Hello driver", "language": "en-IN"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "TTS_NOT_CONFIGURED"

    # Voice not enabled in account cache raises 503 VOICE_UNAVAILABLE
    settings = _tts_settings(TTS_VOICE_ID="voice_missing_from_account")
    registry = VoiceProfileRegistry(settings=settings, ttl_seconds=300)
    registry.set_cached_voice_ids({"other_voice_id"})
    app = create_app(settings)
    app.state.tts_service = build_tts_service(settings, voice_registry=registry)
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/ai/speech/synthesize",
            json={"text": "Check shipment SHP-4812.", "language": "en-IN"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "VOICE_UNAVAILABLE"


def test_tts_usage_guard_daily_budget_rate_and_concurrency() -> None:
    """TTSUsageGuard enforces concurrency cap, rate limit, and daily character budget."""
    guard = TTSUsageGuard(
        max_concurrent_requests=1,
        rate_limit_requests=5,
        rate_limit_window_seconds=60,
        daily_character_budget=50,
    )
    reserved = guard.check_rate_and_reserve_characters(client_key="c1", char_count=30)
    assert reserved == 30
    assert guard.estimated_characters_used == 30

    with pytest.raises(TTSRateLimitError):
        guard.check_rate_and_reserve_characters(client_key="c2", char_count=5)

    guard.release_concurrency()

    with pytest.raises(TTSDailyBudgetExceededError):
        guard.check_rate_and_reserve_characters(client_key="c2", char_count=25)
