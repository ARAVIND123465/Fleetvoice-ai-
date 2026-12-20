"""End-to-end mocked tests for Audio -> STT -> Gemini LLM -> TTS pipeline and partial failures."""

import base64
import io
import logging
import math
import struct
import wave
from types import SimpleNamespace

import av
import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.llm.service import LogisticsChatService, SlidingWindowRateLimiter
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.speech.elevenlabs_stt import ElevenLabsSTTProvider
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.ai.speech.pipeline import VoiceConversationPipeline
from app.ai.speech.service import build_speech_service, build_tts_service
from app.core.config import Settings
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


def _make_wav_bytes(duration_seconds: float = 0.5) -> bytes:
    sr = 16000
    n = max(1, int(duration_seconds * sr))
    pcm = b"".join(
        struct.pack("<h", int(10000 * math.sin(2.0 * math.pi * 440.0 * idx / sr)))
        for idx in range(n)
    )
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm)
    return buf.getvalue()


def _make_mp3_bytes(duration_seconds: float = 0.4) -> bytes:
    sr = 16000
    n = max(1, int(duration_seconds * sr))
    pcm = b"".join(
        struct.pack("<h", int(9000 * math.sin(2.0 * math.pi * 440.0 * idx / sr)))
        for idx in range(n)
    )
    frame = av.AudioFrame(format="s16", layout="mono", samples=n)
    frame.sample_rate = sr
    frame.pts = 0
    frame.planes[0].update(pcm)

    buf = io.BytesIO()
    with av.open(buf, mode="w", format="mp3") as container:
        stream = container.add_stream("libmp3lame", rate=sr, layout="mono")
        resampler = av.AudioResampler(
            format=stream.codec_context.format,
            layout=stream.codec_context.layout,
            rate=sr,
        )
        for rf in resampler.resample(frame):
            for pkt in stream.encode(rf):
                container.mux(pkt)
        for pkt in stream.encode(None):
            container.mux(pkt)
    return buf.getvalue()


def _pipeline_settings(**overrides) -> Settings:
    defaults = dict(
        _env_file=None,
        GEMINI_API_KEY="AIzaPipelineGeminiTestKey000",
        GEMINI_MODEL="gemini-2.5-flash",
        ELEVENLABS_API_KEY="sk_pipeline_elevenlabs_secret",
        STT_MODEL="scribe_v3",
        TTS_MODEL="eleven_v3",
        TTS_VOICE_ID="voice_pipeline_01",
        TTS_OUTPUT_FORMAT="mp3_44100_128",
        STT_MAX_RETRIES=0,
        TTS_MAX_RETRIES=0,
        TTS_DAILY_CHARACTER_BUDGET=2000,
        TTS_MAX_AUDIO_RESPONSE_BYTES=1024 * 1024,
    )
    defaults.update(overrides)
    return Settings(**defaults)


@pytest.mark.parametrize(
    ("req_lang", "stt_iso", "spoken_text", "gemini_reply", "expected_bcp47"),
    [
        (
            "en-IN",
            "eng",
            "Truck KA 01 AB 1234 stopped near Hosur.",
            "Are you safely parked off the road? Please confirm shipment **SHP-4812**.",
            "en-IN",
        ),
        (
            "ta-IN",
            "tam",
            "எங்கள் வண்டி சேலம் அருகே பழுதாகிவிட்டது.",
            "நீங்கள் பாதுகாப்பாக சாலையோரம் வண்டியை நிறுத்தியுள்ளீர்களா?",
            "ta-IN",
        ),
        (
            "hi-IN",
            "hin",
            "गाड़ी हाईवे पर रुकी है।",
            "क्या आपने गाड़ी सुरक्षित जगह पार्क की है?",
            "hi-IN",
        ),
        (
            "kn-IN",
            "kan",
            "ಲಾರಿ ಹಾಸನ ಹತ್ತಿರ ನಿಂತಿದೆ.",
            "ನೀವು ವಾಹನವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸಿದ್ದೀರಾ?",
            "kn-IN",
        ),
    ],
)
def test_complete_multilingual_voice_conversation_pipeline(
    req_lang: str,
    stt_iso: str,
    spoken_text: str,
    gemini_reply: str,
    expected_bcp47: str,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Completes Audio -> STT -> Gemini -> Normalization -> TTS across EN/TA/HI/KN safely."""
    mp3 = _make_mp3_bytes(0.4)
    tts_requests: list[dict] = []

    def stt_handler(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"text": spoken_text, "language_code": stt_iso, "language_probability": 0.96},
        )

    def tts_handler(request: httpx.Request) -> httpx.Response:
        tts_requests.append({"url": str(request.url)})
        return httpx.Response(200, content=mp3, headers={"content-type": "audio/mpeg"})

    def gemini_handler(*, model: str, contents: list, config: object):
        return SimpleNamespace(
            text=gemini_reply,
            usage_metadata=SimpleNamespace(
                prompt_token_count=24, candidates_token_count=14, total_token_count=38
            ),
        )

    settings = _pipeline_settings()
    app = create_app(settings)

    chat_service = LogisticsChatService(
        provider=GeminiLLMProvider(
            api_key=settings.GEMINI_API_KEY,
            model=settings.GEMINI_MODEL,
            client=_FakeGenAIClient(gemini_handler),
        ),
        memory_store=InMemoryConversationStore(
            max_messages_per_session=20,
            ttl_seconds=1800,
            max_active_sessions=50,
        ),
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )
    stt_service = build_speech_service(
        settings,
        stt_provider=ElevenLabsSTTProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            model=settings.STT_MODEL,
            max_retries=0,
            transport=httpx.MockTransport(stt_handler),
        ),
        chat_service=chat_service,
    )
    tts_service = build_tts_service(
        settings,
        tts_provider=ElevenLabsTTSProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(tts_handler),
        ),
    )
    app.state.voice_pipeline = VoiceConversationPipeline(
        settings=settings,
        stt_service=stt_service,
        chat_service=chat_service,
        tts_service=tts_service,
    )

    with caplog.at_level(logging.INFO, logger="fleetvoice"), TestClient(app) as client:
        res = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("driver.wav", _make_wav_bytes(0.5), "audio/wav")},
            data={"language": req_lang, "voice_profile": "driver_assistance"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["transcript"] == spoken_text
        assert body["response"] == gemini_reply
        assert body["language"] == expected_bcp47
        assert body["audio_available"] is True
        assert body["audio_mime_type"] == "audio/mpeg"
        assert base64.b64decode(body["audio_base64"]) == mp3
        assert body["tts_error_code"] is None
        assert body["stt_provider"] == "elevenlabs"
        assert body["llm_provider"] == "gemini"
        assert body["tts_provider"] == "elevenlabs"
        assert body["voice_profile"] == "driver_assistance"
        assert body["latencies"]["total_ms"] >= 1
        assert body["latencies"]["stt_ms"] >= 1
        assert body["latencies"]["llm_ms"] >= 1
        assert body["latencies"]["tts_ms"] >= 1
        assert len(tts_requests) == 1

    log_text = "\n".join(r.getMessage() for r in caplog.records)
    assert "sk_pipeline_elevenlabs_secret" not in log_text
    assert "AIzaPipelineGeminiTestKey000" not in log_text
    assert spoken_text not in log_text


def test_voice_pipeline_session_isolation_and_multi_turn_history() -> None:
    """Preserves text session memory per session_id while keeping separate sessions isolated."""
    mp3 = _make_mp3_bytes(0.3)

    def stt_handler(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"text": "Checked brake pressure.", "language_code": "eng"})

    def tts_handler(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=mp3, headers={"content-type": "audio/mpeg"})

    fake_client = _FakeGenAIClient(
        lambda **_: SimpleNamespace(text="Thank you, stay safe.", usage_metadata=None)
    )
    settings = _pipeline_settings()
    app = create_app(settings)

    chat_service = LogisticsChatService(
        provider=GeminiLLMProvider(
            api_key=settings.GEMINI_API_KEY,
            model=settings.GEMINI_MODEL,
            client=fake_client,  # type: ignore[arg-type]
        ),
        memory_store=InMemoryConversationStore(
            max_messages_per_session=10,
            ttl_seconds=1800,
            max_active_sessions=20,
        ),
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )
    stt_service = build_speech_service(
        settings,
        stt_provider=ElevenLabsSTTProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(stt_handler),
        ),
        chat_service=chat_service,
    )
    tts_service = build_tts_service(
        settings,
        tts_provider=ElevenLabsTTSProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(tts_handler),
        ),
    )
    app.state.voice_pipeline = VoiceConversationPipeline(
        settings=settings,
        stt_service=stt_service,
        chat_service=chat_service,
        tts_service=tts_service,
    )

    with TestClient(app) as client:
        r1 = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("t1.wav", _make_wav_bytes(0.4), "audio/wav")},
        )
        assert r1.status_code == 200
        sid_a = r1.json()["session_id"]

        r2 = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("t2.wav", _make_wav_bytes(0.4), "audio/wav")},
            data={"session_id": sid_a},
        )
        assert r2.status_code == 200
        assert r2.json()["session_id"] == sid_a
        assert len(fake_client.models.calls[-1]["contents"]) == 3

        # Distinct session does not receive session A's turns
        r_b = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("t3.wav", _make_wav_bytes(0.4), "audio/wav")},
        )
        assert r_b.status_code == 200
        assert r_b.json()["session_id"] != sid_a
        assert len(fake_client.models.calls[-1]["contents"]) == 1


def test_voice_pipeline_partial_failure_handling() -> None:
    """STT failure stops pipeline; LLM failure keeps transcript; TTS failure returns text."""

    # 1. STT failure -> Gemini & TTS must NOT run
    llm_called = 0
    tts_called = 0

    def fail_stt(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(503, json={"detail": "STT offline"})

    def count_gemini(**_):
        nonlocal llm_called
        llm_called += 1
        return SimpleNamespace(text="Should not happen", usage_metadata=None)

    def count_tts(_req: httpx.Request) -> httpx.Response:
        nonlocal tts_called
        tts_called += 1
        return httpx.Response(500)

    def build_app_with(stt_fn, gemini_fn, tts_fn, **setting_overrides):
        cfg = _pipeline_settings(**setting_overrides)
        application = create_app(cfg)
        chat_svc = LogisticsChatService(
            provider=GeminiLLMProvider(
                api_key=cfg.GEMINI_API_KEY,
                model=cfg.GEMINI_MODEL,
                max_retries=0,
                client=_FakeGenAIClient(gemini_fn),  # type: ignore[arg-type]
            ),
            memory_store=InMemoryConversationStore(),
            rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
        )
        application.state.voice_pipeline = VoiceConversationPipeline(
            settings=cfg,
            stt_service=build_speech_service(
                cfg,
                stt_provider=ElevenLabsSTTProvider(
                    api_key=cfg.ELEVENLABS_API_KEY,
                    max_retries=0,
                    transport=httpx.MockTransport(stt_fn),
                ),
                chat_service=chat_svc,
            ),
            chat_service=chat_svc,
            tts_service=build_tts_service(
                cfg,
                tts_provider=ElevenLabsTTSProvider(
                    api_key=cfg.ELEVENLABS_API_KEY,
                    max_retries=0,
                    max_audio_bytes=cfg.TTS_MAX_AUDIO_RESPONSE_BYTES,
                    transport=httpx.MockTransport(tts_fn),
                ),
            ),
        )
        return application

    app_stt_fail = build_app_with(fail_stt, count_gemini, count_tts)
    with TestClient(app_stt_fail) as client:
        r = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("s.wav", _make_wav_bytes(0.4), "audio/wav")},
        )
        assert r.status_code == 503
        assert r.json()["error"]["code"] == "STT_UNAVAILABLE"
        assert llm_called == 0 and tts_called == 0

    # 2. Gemini failure -> transcript preserved in error details, TTS NOT called, no fake AI
    def ok_stt(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200, json={"text": "Break down at Hosur toll", "language_code": "eng"}
        )

    def fail_gemini(**_):
        raise httpx.ReadTimeout("gemini timeout")

    app_llm_fail = build_app_with(ok_stt, fail_gemini, count_tts)
    with TestClient(app_llm_fail) as client:
        r = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("s.wav", _make_wav_bytes(0.4), "audio/wav")},
        )
        assert r.status_code == 504
        err = r.json()["error"]
        assert err["code"] == "LLM_TIMEOUT"
        assert err["details"] == [{"transcript": "Break down at Hosur toll", "language": "en-IN"}]
        assert tts_called == 0

    # 3. TTS failure (credits exhausted) -> HTTP 200 with AI text & audio_available=False
    def ok_gemini(**_):
        return SimpleNamespace(text="Please pull over safely off the lane.", usage_metadata=None)

    def quota_tts(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(402, json={"detail": {"message": "Insufficient credits"}})

    app_tts_fail = build_app_with(ok_stt, ok_gemini, quota_tts)
    with TestClient(app_tts_fail) as client:
        r = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("s.wav", _make_wav_bytes(0.4), "audio/wav")},
        )
        assert r.status_code == 200
        body = r.json()
        assert body["transcript"] == "Break down at Hosur toll"
        assert body["response"] == "Please pull over safely off the lane."
        assert body["audio_available"] is False
        assert body["audio_base64"] is None
        assert body["tts_error_code"] == "TTS_CREDITS_EXHAUSTED"

    # 4. Oversized TTS output degrades cleanly with GENERATED_AUDIO_TOO_LARGE
    huge_mp3 = _make_mp3_bytes(4.0)
    assert len(huge_mp3) > 10240

    def large_tts(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=huge_mp3, headers={"content-type": "audio/mpeg"})

    app_size_fail = build_app_with(
        ok_stt,
        ok_gemini,
        large_tts,
        TTS_MAX_AUDIO_RESPONSE_BYTES=10240,
    )
    with TestClient(app_size_fail) as client:
        r = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("s.wav", _make_wav_bytes(0.4), "audio/wav")},
        )
        assert r.status_code == 200
        assert r.json()["audio_available"] is False
        assert r.json()["tts_error_code"] == "GENERATED_AUDIO_TOO_LARGE"

    # 5. Model without Kannada support on /converse returns Gemini Kannada text + TTS error code
    def kn_stt(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"text": "ಲಾರಿ ನಿಂತಿದೆ.", "language_code": "kan"})

    def kn_gemini(**_):
        return SimpleNamespace(text="ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸಿದ್ದೀರಾ?", usage_metadata=None)

    app_kn_fallback = build_app_with(
        kn_stt,
        kn_gemini,
        count_tts,
        TTS_MODEL="eleven_flash_v2_5",
    )
    with TestClient(app_kn_fallback) as client:
        r = client.post(
            "/api/v1/ai/speech/converse",
            files={"audio": ("kn.wav", _make_wav_bytes(0.4), "audio/wav")},
            data={"language": "kn-IN"},
        )
        assert r.status_code == 200
        body = r.json()
        assert body["language"] == "kn-IN"
        assert "ಸುರಕ್ಷಿತವಾಗಿ" in body["response"]
        assert body["audio_available"] is False
        assert body["tts_error_code"] == "UNSUPPORTED_TTS_LANGUAGE"
