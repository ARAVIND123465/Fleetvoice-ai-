"""Comprehensive tests for Public Let's Talk Voice AI Demo backend endpoints & WS."""

import asyncio
import io
import json
import math
import struct
import time
import wave
from types import SimpleNamespace

import av
import httpx
import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.ai.demo.service import build_public_demo_service
from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.prompts.public_demo_prompt import build_public_demo_system_prompt
from app.ai.realtime.elevenlabs_realtime_stt import BaseRealtimeSTTClient, RealtimeSTTEvent
from app.ai.realtime.streaming_tts import BaseStreamingTTSClient, TTSStreamChunk
from app.ai.speech.elevenlabs_stt import ElevenLabsSTTProvider
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.core.config import Settings
from app.main import create_app


def _make_wav_bytes(duration_seconds: float = 0.5, sample_rate: int = 16000) -> bytes:
    n = max(1, int(duration_seconds * sample_rate))
    pcm = b"".join(
        struct.pack("<h", int(8000 * math.sin(2.0 * math.pi * 440.0 * idx / sample_rate)))
        for idx in range(n)
    )
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm)
    return buf.getvalue()


def _make_mp3_bytes(duration_seconds: float = 0.4) -> bytes:
    sr = 16000
    n = max(1, int(duration_seconds * sr))
    pcm = b"".join(
        struct.pack("<h", int(8000 * math.sin(2.0 * math.pi * 440.0 * idx / sr)))
        for idx in range(n)
    )
    frame = av.AudioFrame(format="s16", layout="mono", samples=n)
    frame.sample_rate = sr
    frame.pts = 0
    frame.planes[0].update(pcm)

    out = io.BytesIO()
    with av.open(out, mode="w", format="mp3") as container:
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
    return out.getvalue()


class _FakeSyncModels:
    def __init__(self, handler) -> None:
        self._handler = handler
        self.calls: list[dict] = []

    def generate_content(self, *, model: str, contents: list, config: object):
        self.calls.append({"model": model, "contents": contents, "config": config})
        return self._handler(model=model, contents=contents, config=config)


class _FakeAsyncModels:
    def __init__(self, chunks_factory) -> None:
        self._chunks_factory = chunks_factory

    async def generate_content_stream(self, *, model: str, contents: list, config: object):
        chunks = self._chunks_factory(model=model, contents=contents, config=config)

        async def _iter():
            for ch in chunks:
                await asyncio.sleep(0)
                yield ch

        return _iter()


class _FakeGenAIClient:
    def __init__(self, *, sync_handler=None, async_factory=None) -> None:
        self.models = _FakeSyncModels(
            sync_handler
            or (
                lambda **_: SimpleNamespace(
                    text="Are you safely parked off the highway?",
                    usage_metadata=SimpleNamespace(
                        prompt_token_count=20, candidates_token_count=10, total_token_count=30
                    ),
                )
            )
        )
        self.aio = SimpleNamespace(
            models=_FakeAsyncModels(
                async_factory
                or (
                    lambda **_: [
                        SimpleNamespace(
                            text="Are you safely parked near Salem?",
                            usage_metadata=SimpleNamespace(
                                prompt_token_count=18,
                                candidates_token_count=9,
                                total_token_count=27,
                            ),
                        )
                    ]
                )
            )
        )


class _FakeRealtimeSTT(BaseRealtimeSTTClient):
    def __init__(self, script: list[RealtimeSTTEvent]) -> None:
        self._script = script
        self.closed = False
        self._gate = asyncio.Event()

    async def connect(self, **kwargs) -> None:
        _ = kwargs
        self.closed = False

    async def send_audio_chunk(self, pcm_bytes: bytes, *, commit: bool = False) -> None:
        _ = pcm_bytes, commit

    async def commit_turn(self) -> None:
        return None

    async def receive_events(self):
        for evt in self._script:
            await asyncio.sleep(0.01)
            yield evt
        await self._gate.wait()

    async def close(self) -> None:
        self.closed = True
        self._gate.set()


class _FakeStreamingTTS(BaseStreamingTTSClient):
    async def stream_speech(self, **kwargs):
        _ = kwargs
        yield TTSStreamChunk(
            audio_bytes=b"\x01\x02" * 200,
            chunk_seq=0,
            is_first_byte=True,
            elapsed_ms=8,
        )


def _demo_settings(**overrides) -> Settings:
    defaults = dict(
        _env_file=None,
        GEMINI_API_KEY="AIzaTestDemoGeminiKey000",
        ELEVENLABS_API_KEY="sk_test_demo_eleven_000",
        TTS_VOICE_ID="voice_demo_01",
        PUBLIC_VOICE_DEMO_ENABLED=True,
        REALTIME_VOICE_ENABLED=True,
        DEMO_MAX_SESSION_SECONDS=120,
        DEMO_MAX_TURNS=6,
        DEMO_MAX_CONCURRENT_SESSIONS=1,
        DEMO_MAX_SESSIONS_PER_IP_PER_HOUR=3,
        DEMO_DAILY_SESSION_LIMIT=20,
        DEMO_MAX_TURN_SECONDS=30,
        DEMO_IDLE_TIMEOUT_SECONDS=20,
        DEMO_SESSION_TOKEN_TTL_SECONDS=180,
        DEMO_ALLOWED_ORIGINS=["http://localhost:5173"],
        DEMO_DAILY_AUDIO_SECONDS_BUDGET=900,
        DEMO_DAILY_CHARACTER_BUDGET=3000,
    )
    defaults.update(overrides)
    return Settings(**defaults)


def test_public_demo_disabled_by_default_and_origin_validation() -> None:
    """Rejects demo creation when PUBLIC_VOICE_DEMO_ENABLED=false or Origin disallowed."""
    disabled_cfg = _demo_settings(PUBLIC_VOICE_DEMO_ENABLED=False)
    app_off = create_app(disabled_cfg)
    with TestClient(app_off) as client:
        st = client.get("/api/v1/demo/status")
        assert st.status_code == 200
        assert st.json()["enabled"] is False
        assert st.json()["status"] == "disabled"

        cr = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "en-IN"},
        )
        assert cr.status_code == 403
        assert cr.json()["error"]["code"] == "PUBLIC_DEMO_DISABLED"

    # Bad Origin rejected when enabled
    enabled_cfg = _demo_settings()
    app_on = create_app(enabled_cfg)
    with TestClient(app_on) as client:
        bad_orig = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "https://evil.example.com"},
            json={"language": "en-IN"},
        )
        assert bad_orig.status_code == 403
        assert bad_orig.json()["error"]["code"] == "ORIGIN_FORBIDDEN"


def test_demo_prompt_restrictions_and_scenario_guidance() -> None:
    """Demo prompt enforces safety, forbids fake dispatch/PII, and blocks prompt leaks."""
    prompt = build_public_demo_system_prompt(
        response_language_bcp47="ta-IN",
        mixed_language_detected=True,
        user_text="என்னோட truck Salem பக்கத்துல SHP-4812 breakdown ஆயிடுச்சு.",
    )
    assert "FleetVoice AI" in prompt
    assert "safely parked" in prompt
    assert "NEVER claim that you actually dispatched" in prompt
    assert "NEVER request sensitive personal data" in prompt
    assert "zero access to company accounts" in prompt
    assert "SHP-4812" in prompt


def test_demo_session_auth_isolation_expiration_rate_and_turn_limits() -> None:
    """Verifies token ownership, expiry (410), isolation, IP hourly cap & DELETE cleanup."""
    settings = _demo_settings(
        DEMO_MAX_CONCURRENT_SESSIONS=2,
        DEMO_MAX_SESSIONS_PER_IP_PER_HOUR=2,
        DEMO_MAX_TURNS=2,
        DEMO_DAILY_SESSION_LIMIT=5,
    )
    fake_ai = _FakeGenAIClient()
    llm = GeminiLLMProvider(
        api_key=settings.GEMINI_API_KEY,
        model=settings.GEMINI_MODEL,
        client=fake_ai,
    )
    app = create_app(settings)
    app.state.demo_service = build_public_demo_service(settings, llm_provider=llm)

    with TestClient(app) as client:
        # 1. Create Visitor A session
        s1_res = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "en-IN"},
        )
        assert s1_res.status_code == 200
        s1 = s1_res.json()
        sid1, tok1 = s1["session_id"], s1["demo_token"]
        assert sid1.startswith("demo_")

        # Missing or wrong token rejected (401)
        assert client.get(f"/api/v1/demo/sessions/{sid1}").status_code == 401
        assert (
            client.get(
                f"/api/v1/demo/sessions/{sid1}",
                headers={"X-Demo-Token": "forged.token"},
            ).status_code
            == 401
        )

        # Turn 1 + Turn 2 succeed; Turn 3 exceeds DEMO_MAX_TURNS=2 cleanly (429)
        t1 = client.post(
            f"/api/v1/demo/sessions/{sid1}/text-turn",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": tok1},
            json={"message": "My truck stopped near Salem."},
        )
        assert t1.status_code == 200
        assert t1.json()["turn_count"] == 1
        assert t1.json()["max_turns"] == 2

        # Switch language to Tamil mid-session keeping context
        patch_lang = client.patch(
            f"/api/v1/demo/sessions/{sid1}/language",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": tok1},
            json={"preferred_language": "ta-IN", "mode": "manual"},
        )
        assert patch_lang.status_code == 200
        assert patch_lang.json()["preferred_language"] == "ta-IN"

        t2 = client.post(
            f"/api/v1/demo/sessions/{sid1}/text-turn",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": tok1},
            json={"message": "சேலம் அருகே SHP-4812 உள்ளது."},
        )
        assert t2.status_code == 200
        assert t2.json()["turn_count"] == 2
        # Verify Turn 2 history includes Turn 1 in isolated demo memory store
        assert len(fake_ai.models.calls[1]["contents"]) > len(fake_ai.models.calls[0]["contents"])

        t3 = client.post(
            f"/api/v1/demo/sessions/{sid1}/text-turn",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": tok1},
            json={"message": "One more question"},
        )
        assert t3.status_code == 429
        assert t3.json()["error"]["code"] == "DEMO_BUDGET_EXCEEDED"

        # 2. Visitor B session cannot inspect or hijack Visitor A, and starts empty memory
        s2_res = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "hi-IN"},
        )
        assert s2_res.status_code == 200
        s2 = s2_res.json()
        sid2, tok2 = s2["session_id"], s2["demo_token"]

        assert (
            client.get(
                f"/api/v1/demo/sessions/{sid1}",
                headers={"X-Demo-Token": tok2},
            ).status_code
            == 401
        )
        # Ensure public demo sessions did NOT pollute internal /api/v1/ai chat memory
        assert app.state.chat_service.memory_store.has_session(sid1) is False

        # 3. IP hourly limit reached on 3rd session creation from same IP (limit=2)
        s3_blocked = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "en-IN"},
        )
        assert s3_blocked.status_code == 429
        assert s3_blocked.json()["error"]["code"] == "DEMO_RATE_LIMIT_EXCEEDED"

        # 4. Simulate session expiration cleanly (410)
        rec2 = app.state.demo_service.session_store.verify_token_and_get_session(
            session_id=sid2, token=tok2
        )
        rec2.expires_monotonic = time.monotonic() - 5.0
        exp_resp = client.post(
            f"/api/v1/demo/sessions/{sid2}/text-turn",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": tok2},
            json={"message": "Still here?"},
        )
        assert exp_resp.status_code == 410
        assert exp_resp.json()["error"]["code"] == "DEMO_SESSION_EXPIRED"

        # 5. DELETE closes session, revokes token, and clears memory cleanly
        del_res = client.delete(
            f"/api/v1/demo/sessions/{sid1}",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": tok1},
        )
        assert del_res.status_code == 200
        assert del_res.json()["closed"] is True
        assert (
            client.get(
                f"/api/v1/demo/sessions/{sid1}",
                headers={"X-Demo-Token": tok1},
            ).status_code
            == 401
        )


def test_demo_turn_based_voice_fallback_and_provider_error_handling() -> None:
    """Turn-based fallback transcribes audio, replies via demo prompt, & degrades gracefully."""
    settings = _demo_settings()
    mp3_bytes = _make_mp3_bytes(0.4)
    fake_ai = _FakeGenAIClient()
    llm = GeminiLLMProvider(
        api_key=settings.GEMINI_API_KEY,
        model=settings.GEMINI_MODEL,
        client=fake_ai,
    )

    def stt_ok(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "text": "My truck broke down near Salem with shipment SHP-4812.",
                "language_code": "eng",
                "language_probability": 0.96,
            },
        )

    def tts_quota_fail(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(402, json={"detail": {"message": "Insufficient credits"}})

    def tts_ok(_req: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=mp3_bytes, headers={"content-type": "audio/mpeg"})

    # 1. Full turn-based success with Base64 audio
    app = create_app(settings)
    app.state.demo_service = build_public_demo_service(
        settings,
        llm_provider=llm,
        stt_provider=ElevenLabsSTTProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(stt_ok),
        ),
        tts_provider=ElevenLabsTTSProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(tts_ok),
        ),
    )

    with TestClient(app) as client:
        s = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "auto"},
        ).json()
        turn = client.post(
            f"/api/v1/demo/sessions/{s['session_id']}/voice-turn",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": s["demo_token"]},
            files={"audio": ("demo.wav", _make_wav_bytes(0.5), "audio/wav")},
            data={"language": "auto"},
        )
        assert turn.status_code == 200
        body = turn.json()
        assert body["audio_available"] is True
        assert body["audio_base64"]
        assert body["turn_count"] == 1
        assert "SHP-4812" in body["transcript"]
        assert "NEVER claim" in fake_ai.models.calls[0]["config"].system_instruction

        # Verify GET session reflects audio, token & char usage
        details = client.get(
            f"/api/v1/demo/sessions/{s['session_id']}",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": s["demo_token"]},
        ).json()
        assert details["turn_count"] == 1
        assert details["tts_characters_used"] > 0
        assert details["transport_mode"] == "turn_based"

    # 2. TTS credits exhausted gracefully degrades to validated text output
    app2 = create_app(settings)
    app2.state.demo_service = build_public_demo_service(
        settings,
        llm_provider=llm,
        stt_provider=ElevenLabsSTTProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(stt_ok),
        ),
        tts_provider=ElevenLabsTTSProvider(
            api_key=settings.ELEVENLABS_API_KEY,
            max_retries=0,
            transport=httpx.MockTransport(tts_quota_fail),
        ),
    )
    with TestClient(app2) as client:
        s2 = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "en-IN"},
        ).json()
        turn2 = client.post(
            f"/api/v1/demo/sessions/{s2['session_id']}/voice-turn",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": s2["demo_token"]},
            files={"audio": ("demo.wav", _make_wav_bytes(0.5), "audio/wav")},
        )
        assert turn2.status_code == 200
        b2 = turn2.json()
        assert b2["audio_available"] is False
        assert b2["tts_error_code"] == "TTS_CREDITS_EXHAUSTED"
        assert "safely parked" in b2["response"].lower()


def test_public_demo_websocket_origin_security_streaming_and_cleanup() -> None:
    """Tests WS /api/v1/demo/voice origin blocking, live loop, interruption & slot release."""
    settings = _demo_settings()
    fake_ai = _FakeGenAIClient()
    llm = GeminiLLMProvider(
        api_key=settings.GEMINI_API_KEY,
        model=settings.GEMINI_MODEL,
        client=fake_ai,
    )
    script = [
        RealtimeSTTEvent(kind="session_started", provider_session_id="up_demo_1"),
        RealtimeSTTEvent(
            kind="partial_transcript",
            text="Truck stopped",
            language_code="eng",
        ),
        RealtimeSTTEvent(
            kind="committed_transcript",
            text="Truck stopped near Salem toll.",
            language_code="eng",
            language_probability=0.95,
        ),
    ]
    stt_mock = _FakeRealtimeSTT(script)
    app = create_app(settings)
    app.state.demo_service = build_public_demo_service(
        settings,
        llm_provider=llm,
        streaming_tts_client=_FakeStreamingTTS(),
        realtime_stt_factory=lambda: stt_mock,
    )

    with TestClient(app) as client:
        sess = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "auto"},
        ).json()
        sid, tok = sess["session_id"], sess["demo_token"]

        # Reject invalid WebSocket origin cleanly
        with (
            pytest.raises(WebSocketDisconnect) as exc_info,
            client.websocket_connect(
                f"/api/v1/demo/voice?session_id={sid}&token={tok}",
                headers={"Origin": "https://evil.example.com"},
            ),
        ):
            pass
        assert exc_info.value.code == 1008

        # Authorized WebSocket streams transcripts & FVA1 audio frames, then frees slot
        with client.websocket_connect(
            f"/api/v1/demo/voice?session_id={sid}&token={tok}",
            headers={"Origin": "http://localhost:5173"},
        ) as ws:
            ready = ws.receive_json()
            assert ready["type"] == "session.ready"
            assert ready["max_turns"] == settings.DEMO_MAX_TURNS

            ws.send_bytes(b"\x01\x02" * 1600)

            got_audio = False
            for _ in range(25):
                msg = ws.receive()
                if "bytes" in msg and msg["bytes"]:
                    assert msg["bytes"][:4] == b"FVA1"
                    got_audio = True
                elif "text" in msg and msg["text"]:
                    parsed = json.loads(msg["text"])
                    if parsed["type"] == "audio.end" and got_audio:
                        break
            assert got_audio is True
            ws.send_text(json.dumps({"type": "session.end"}))

        assert stt_mock.closed is True
        snap = app.state.demo_service.session_store.status_snapshot()
        assert snap["active_sessions"] >= 0
        # WS slot was released cleanly
        assert sid not in app.state.demo_service.session_store._active_ws_sessions


def test_demo_global_daily_audio_and_character_budget_enforcement() -> None:
    """Blocks new demo sessions once daily character or audio seconds budgets are exhausted."""
    settings = _demo_settings(
        DEMO_MAX_CONCURRENT_SESSIONS=3,
        DEMO_MAX_SESSIONS_PER_IP_PER_HOUR=10,
        DEMO_DAILY_SESSION_LIMIT=20,
        DEMO_DAILY_CHARACTER_BUDGET=100,
        DEMO_DAILY_AUDIO_SECONDS_BUDGET=30,
    )
    fake_ai = _FakeGenAIClient()
    llm = GeminiLLMProvider(
        api_key=settings.GEMINI_API_KEY,
        model=settings.GEMINI_MODEL,
        client=fake_ai,
    )
    app = create_app(settings)
    app.state.demo_service = build_public_demo_service(settings, llm_provider=llm)

    with TestClient(app) as client:
        s1 = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "en-IN"},
        )
        assert s1.status_code == 200
        d1 = s1.json()

        # Simulate a turn recording 120 TTS characters (> DEMO_DAILY_CHARACTER_BUDGET=100)
        app.state.demo_service.session_store.record_turn_usage(
            d1["session_id"],
            prompt_tokens=10,
            candidates_tokens=15,
            tts_chars=120,
            audio_seconds=2.5,
        )
        client.delete(
            f"/api/v1/demo/sessions/{d1['session_id']}",
            headers={"Origin": "http://localhost:5173", "X-Demo-Token": d1["demo_token"]},
        )

        # Next visitor session is rejected due to daily capacity budget exhaustion
        s2 = client.post(
            "/api/v1/demo/sessions",
            headers={"Origin": "http://localhost:5173"},
            json={"language": "en-IN"},
        )
        assert s2.status_code == 429
        assert s2.json()["error"]["code"] == "DEMO_BUDGET_EXCEEDED"
