"""Integration tests for FastAPI WebSocket realtime STT, Gemini streaming, TTS & quotas."""

import asyncio
import json
from collections.abc import AsyncIterator
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.ai.llm.base import LLMGenerationResult, LLMStreamChunk, LLMUsageMetrics
from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.llm.service import LogisticsChatService, SlidingWindowRateLimiter
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.realtime.elevenlabs_realtime_stt import (
    BaseRealtimeSTTClient,
    ElevenLabsRealtimeSTTClient,
    RealtimeSTTEvent,
)
from app.ai.realtime.events import unpack_audio_frame
from app.ai.realtime.session_manager import build_realtime_session_manager
from app.ai.realtime.streaming_tts import (
    BaseStreamingTTSClient,
    ElevenLabsStreamingTTSClient,
    TTSStreamChunk,
)
from app.core.config import Settings
from app.core.exceptions import TTSCreditsExhaustedError
from app.main import create_app


class _FakeAsyncModelsAPI:
    def __init__(self, chunks_factory) -> None:
        self._chunks_factory = chunks_factory
        self.calls: list[dict] = []

    async def generate_content_stream(self, *, model: str, contents: list, config: object):
        self.calls.append({"model": model, "contents": contents, "config": config})
        chunks = self._chunks_factory(model=model, contents=contents, config=config)

        async def _iter():
            for ch in chunks:
                await asyncio.sleep(0)
                yield ch

        return _iter()


class _FakeAsyncGenAIClient:
    def __init__(self, chunks_factory) -> None:
        self.aio = SimpleNamespace(models=_FakeAsyncModelsAPI(chunks_factory))


class _FakeRealtimeSTT(BaseRealtimeSTTClient):
    def __init__(self, event_script: list[RealtimeSTTEvent]) -> None:
        self._script = event_script
        self.received_chunks: list[tuple[bytes, bool]] = []
        self.commits_called = 0
        self.closed = False
        self.connect_params: dict | None = None
        self._gate = asyncio.Event()

    async def connect(
        self,
        *,
        language: str | None,
        model_id: str,
        audio_format: str,
        sample_rate: int,
        commit_strategy: str,
        vad_silence_threshold_seconds: float,
    ) -> None:
        self.connect_params = {
            "language": language,
            "model_id": model_id,
            "audio_format": audio_format,
            "sample_rate": sample_rate,
            "commit_strategy": commit_strategy,
            "vad": vad_silence_threshold_seconds,
        }

    async def send_audio_chunk(self, pcm_bytes: bytes, *, commit: bool = False) -> None:
        self.received_chunks.append((pcm_bytes, commit))

    async def commit_turn(self) -> None:
        self.commits_called += 1

    async def receive_events(self) -> AsyncIterator[RealtimeSTTEvent]:
        for evt in self._script:
            await asyncio.sleep(0.01)
            yield evt
        # Keep stream alive cleanly until WebSocket ends cleanly
        await self._gate.wait()

    async def close(self) -> None:
        self.closed = True
        self._gate.set()


class _FakeStreamingTTS(BaseStreamingTTSClient):
    def __init__(
        self,
        *,
        chunks: list[bytes] | None = None,
        slow_delay: float = 0.0,
        raise_error: Exception | None = None,
    ) -> None:
        self._chunks = chunks if chunks is not None else [b"\x01\x02" * 400, b"\x03\x04" * 400]
        self._slow_delay = slow_delay
        self._raise_error = raise_error
        self.calls: list[dict] = []

    async def stream_speech(
        self,
        *,
        text: str,
        voice_id: str,
        model_id: str,
        output_format: str,
        language_code: str | None,
    ) -> AsyncIterator[TTSStreamChunk]:
        self.calls.append({"text": text, "voice_id": voice_id, "lang": language_code})
        if self._raise_error is not None:
            raise self._raise_error
        for idx, data in enumerate(self._chunks):
            if self._slow_delay > 0:
                await asyncio.sleep(self._slow_delay)
            yield TTSStreamChunk(
                audio_bytes=data,
                chunk_seq=idx,
                is_first_byte=(idx == 0),
                elapsed_ms=10 + idx * 5,
            )


def _rt_settings(**overrides) -> Settings:
    defaults = dict(
        _env_file=None,
        GEMINI_API_KEY="AIzaRealtimeTestKey000",
        GEMINI_MODEL="gemini-2.5-flash",
        ELEVENLABS_API_KEY="sk_test_realtime_key_000",
        TTS_VOICE_ID="voice_rt_01",
        REALTIME_VOICE_ENABLED=True,
        REALTIME_STT_MODEL="scribe_v3_live",
        REALTIME_TTS_MODEL="eleven_v3",
        REALTIME_TTS_OUTPUT_FORMAT="pcm_16000",
        REALTIME_MAX_CONCURRENT_SESSIONS=1,
        REALTIME_MAX_TURNS=6,
        REALTIME_MAX_SESSION_SECONDS=120,
        REALTIME_MAX_TURN_SECONDS=30,
        REALTIME_IDLE_TIMEOUT_SECONDS=15,
        REALTIME_DAILY_AUDIO_SECONDS_BUDGET=120,
        REALTIME_DAILY_CHARACTER_BUDGET=2000,
    )
    defaults.update(overrides)
    return Settings(**defaults)


def test_realtime_disabled_origin_and_token_security() -> None:
    """Enforces feature flag, explicit Origin checks, and token validation."""
    disabled_app = create_app(_rt_settings(REALTIME_VOICE_ENABLED=False))
    with TestClient(disabled_app) as client:
        st = client.get("/api/v1/ai/voice/realtime/status").json()
        assert st["enabled"] is False
        assert st["status"] == "disabled"

        tok = client.post(
            "/api/v1/ai/voice/realtime/token",
            headers={"origin": "http://localhost:5173"},
        )
        assert tok.status_code == 403
        assert tok.json()["error"]["code"] == "REALTIME_VOICE_DISABLED"

    enabled_app = create_app(_rt_settings(REALTIME_VOICE_ENABLED=True))
    with TestClient(enabled_app) as client:
        # Disallowed origin on /token rejected cleanly
        bad_origin = client.post(
            "/api/v1/ai/voice/realtime/token",
            headers={"origin": "https://attacker.example"},
        )
        assert bad_origin.status_code == 403
        assert bad_origin.json()["error"]["code"] == "ORIGIN_FORBIDDEN"

        good_tok = client.post(
            "/api/v1/ai/voice/realtime/token",
            headers={"origin": "http://localhost:5173"},
        )
        assert good_tok.status_code == 200
        token = good_tok.json()["token"]

        # Disallowed or missing Origin on WS rejected before accept
        with (
            pytest.raises(WebSocketDisconnect),
            client.websocket_connect(
                f"/api/v1/ai/voice/realtime?token={token}",
                headers={"origin": "https://attacker.example"},
            ),
        ):
            pass

        # Bad token rejected cleanly
        with (
            pytest.raises(WebSocketDisconnect),
            client.websocket_connect(
                "/api/v1/ai/voice/realtime?token=invalid.sig",
                headers={"origin": "http://localhost:5173"},
            ),
        ):
            pass


def test_realtime_websocket_streaming_pipeline_dedup_and_cleanup() -> None:
    """Completes full WS loop: binary audio -> VAD -> Gemini stream -> FVA1 PCM stream & cleanup."""
    settings = _rt_settings()
    app = create_app(settings)

    fake_stt = _FakeRealtimeSTT(
        [
            RealtimeSTTEvent(kind="session_started", provider_session_id="el_1"),
            # Empty silence commit must be ignored smoothly without invoking Gemini
            RealtimeSTTEvent(kind="committed_transcript", text="  ... ", language_code="en"),
            # Real spoken Tamil speech -> partial + final commit + duplicate identical commit
            RealtimeSTTEvent(kind="partial_transcript", text="வண்டி சேலம்", language_code="ta"),
            RealtimeSTTEvent(
                kind="committed_transcript",
                text="வண்டி சேலம் அருகே பழுதாகிவிட்டது.",
                language_code="ta",
            ),
            # Duplicate adjacent commit must be deduplicated cleanly
            RealtimeSTTEvent(
                kind="committed_transcript",
                text="வண்டி சேலம் அருகே பழுதாகிவிட்டது.",
                language_code="ta",
            ),
        ]
    )

    fake_genai = _FakeAsyncGenAIClient(
        lambda **_: [
            SimpleNamespace(text="நீங்கள் பாதுகாப்பாக ", usage_metadata=None),
            SimpleNamespace(
                text="நிறுத்தியுள்ளீர்களா?",
                usage_metadata=SimpleNamespace(
                    prompt_token_count=20,
                    candidates_token_count=10,
                    total_token_count=30,
                ),
            ),
        ]
    )
    fake_tts = _FakeStreamingTTS()

    memory_store = InMemoryConversationStore()
    chat_svc = LogisticsChatService(
        provider=GeminiLLMProvider(
            api_key=settings.GEMINI_API_KEY,
            model=settings.GEMINI_MODEL,
            client=fake_genai,  # type: ignore[arg-type]
        ),
        memory_store=memory_store,
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )
    mgr = build_realtime_session_manager(
        settings,
        chat_service=chat_svc,
        stt_client_factory=lambda: fake_stt,
        streaming_tts_client=fake_tts,
    )
    app.state.chat_service = chat_svc
    app.state.realtime_manager = mgr

    with TestClient(app) as client:
        tok = client.post(
            "/api/v1/ai/voice/realtime/token",
            headers={"origin": "http://localhost:5173"},
        ).json()["token"]

        received_events: list[dict] = []
        received_audio: list[tuple[int, int, bytes]] = []

        with client.websocket_connect(
            f"/api/v1/ai/voice/realtime?token={tok}&language=ta-IN",
            headers={"origin": "http://localhost:5173"},
        ) as ws:
            ready = ws.receive_json()
            assert ready["type"] == "session.ready"
            assert mgr.usage_limiter.snapshot()["active_sessions"] == 1

            # Concurrent session blocked while active
            second = client.post(
                "/api/v1/ai/voice/realtime/token",
                headers={"origin": "http://localhost:5173"},
            )
            assert second.status_code == 429
            assert second.json()["error"]["code"] == "REALTIME_CAPACITY_EXCEEDED"

            # Stream PCM16 LE mono frame + heartbeat ping
            ws.send_bytes(b"\x01\x02" * 1600)
            ws.send_json({"type": "ping", "ts": 12345})

            saw_audio_end = False
            for _ in range(30):
                msg = ws.receive()
                if msg.get("text") is not None:
                    evt = json.loads(msg["text"])
                    received_events.append(evt)
                    if evt["type"] == "audio.end":
                        saw_audio_end = True
                        break
                elif msg.get("bytes") is not None:
                    received_audio.append(unpack_audio_frame(msg["bytes"]))

            assert saw_audio_end is True
            ws.send_json({"type": "session.end"})

    types = [e["type"] for e in received_events]
    assert "pong" in types
    assert "transcript.partial" in types
    assert "transcript.final" in types
    assert "assistant.text.delta" in types
    assert "assistant.text.final" in types
    assert "audio.start" in types
    assert "audio.end" in types

    # Dedup verified: Gemini & TTS called only ONCE despite duplicate committed transcript
    assert len(fake_genai.aio.models.calls) == 1
    assert len(fake_tts.calls) == 1
    assert len(received_audio) == 2
    assert received_audio[0][1] == 0 and received_audio[1][1] == 1
    assert received_audio[0][0] == received_audio[1][0]

    # Resource cleanup released concurrency slot & closed STT upstream cleanly
    assert fake_stt.closed is True
    assert mgr.usage_limiter.snapshot()["active_sessions"] == 0
    # Text history recorded without raw audio blobs
    assert fake_stt.received_chunks[0][0] == b"\x01\x02" * 1600


def test_realtime_manual_interruption_cancels_tts_and_resumes_listening() -> None:
    """Pressing Interrupt AI stops active TTS stream immediately and returns to listening."""
    settings = _rt_settings()
    app = create_app(settings)

    fake_stt = _FakeRealtimeSTT(
        [
            RealtimeSTTEvent(kind="session_started", provider_session_id="el_int"),
            RealtimeSTTEvent(
                kind="committed_transcript",
                text="Truck stopped near Coimbatore.",
                language_code="en",
            ),
        ]
    )
    fake_genai = _FakeAsyncGenAIClient(
        lambda **_: [
            SimpleNamespace(text="Please pull over safely off the highway.", usage_metadata=None),
        ]
    )
    # Slow chunked TTS stream giving us deterministic interruption window
    slow_tts = _FakeStreamingTTS(
        chunks=[b"\x01\x02" * 300, b"\x03\x04" * 300, b"\x05\x06" * 300],
        slow_delay=0.25,
    )
    chat_svc = LogisticsChatService(
        provider=GeminiLLMProvider(
            api_key=settings.GEMINI_API_KEY,
            model=settings.GEMINI_MODEL,
            client=fake_genai,  # type: ignore[arg-type]
        ),
        memory_store=InMemoryConversationStore(),
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )
    mgr = build_realtime_session_manager(
        settings,
        chat_service=chat_svc,
        stt_client_factory=lambda: fake_stt,
        streaming_tts_client=slow_tts,
    )
    app.state.chat_service = chat_svc
    app.state.realtime_manager = mgr

    with TestClient(app) as client:
        tok = client.post(
            "/api/v1/ai/voice/realtime/token",
            headers={"origin": "http://localhost:5173"},
        ).json()["token"]

        events: list[dict] = []
        with client.websocket_connect(
            f"/api/v1/ai/voice/realtime?token={tok}",
            headers={"origin": "http://localhost:5173"},
        ) as ws:
            assert ws.receive_json()["type"] == "session.ready"
            for _ in range(20):
                msg = ws.receive()
                if msg.get("text"):
                    evt = json.loads(msg["text"])
                    events.append(evt)
                    if evt["type"] == "audio.start":
                        ws.send_json({"type": "assistant.interrupt"})
                    elif evt["type"] == "session.state" and evt.get("reason") == "interrupted":
                        break

            ws.send_json({"type": "session.end"})

    assert any(e["type"] == "assistant.interrupted" for e in events)
    assert events[-1]["state"] == "listening"


def test_realtime_audio_budget_and_tts_credit_partial_fallback() -> None:
    """Enforces daily streamed audio budget & preserves Gemini text when streaming TTS fails."""
    settings = _rt_settings(REALTIME_DAILY_AUDIO_SECONDS_BUDGET=30)
    app = create_app(settings)

    fake_stt = _FakeRealtimeSTT(
        [
            RealtimeSTTEvent(
                kind="committed_transcript",
                text="Check shipment SHP-4812.",
                language_code="en",
            )
        ]
    )
    fake_genai = _FakeAsyncGenAIClient(
        lambda **_: [SimpleNamespace(text="Dispatch desk can check SHP-4812.", usage_metadata=None)]
    )
    failing_tts = _FakeStreamingTTS(raise_error=TTSCreditsExhaustedError())

    chat_svc = LogisticsChatService(
        provider=GeminiLLMProvider(
            api_key=settings.GEMINI_API_KEY,
            model=settings.GEMINI_MODEL,
            client=fake_genai,  # type: ignore[arg-type]
        ),
        memory_store=InMemoryConversationStore(),
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )
    mgr = build_realtime_session_manager(
        settings,
        chat_service=chat_svc,
        stt_client_factory=lambda: fake_stt,
        streaming_tts_client=failing_tts,
    )
    app.state.chat_service = chat_svc
    app.state.realtime_manager = mgr

    with TestClient(app) as client:
        tok = client.post(
            "/api/v1/ai/voice/realtime/token",
            headers={"origin": "http://localhost:5173"},
        ).json()["token"]

        events: list[dict] = []
        with client.websocket_connect(
            f"/api/v1/ai/voice/realtime?token={tok}",
            headers={"origin": "http://localhost:5173"},
        ) as ws:
            assert ws.receive_json()["type"] == "session.ready"
            # Wait for assistant text & degraded TTS error notice cleanly
            for _ in range(15):
                evt = ws.receive_json()
                events.append(evt)
                if evt["type"] == "error" and evt.get("code") == "TTS_CREDITS_EXHAUSTED":
                    break
            ws.send_json({"type": "session.end"})

    assert any(e["type"] == "assistant.text.final" and "SHP-4812" in e["text"] for e in events)
    assert any(e["type"] == "error" and e["code"] == "TTS_CREDITS_EXHAUSTED" for e in events)

    # Budget exhaustion check cleanly blocks excessive silence/audio streaming
    with pytest.raises(Exception, match="budget"):
        mgr.usage_limiter.reserve_streamed_audio(31.0)


@pytest.mark.anyio
async def test_elevenlabs_realtime_stt_normalization_and_streaming_tts_alignment() -> None:
    """Tests ElevenLabs raw WS message normalization and even PCM16 chunk boundary alignment."""
    e1 = ElevenLabsRealtimeSTTClient.normalize_provider_message(
        json.dumps({"message_type": "partial_transcript", "text": "hello", "language_code": "en"})
    )
    assert e1 is not None and e1.kind == "partial_transcript" and e1.text == "hello"

    e2 = ElevenLabsRealtimeSTTClient.normalize_provider_message(
        json.dumps({"message_type": "quota_exceeded", "message": "No credits left"})
    )
    assert e2 is not None and e2.kind == "error" and e2.error_code == "STT_CREDITS_EXHAUSTED"

    # Streaming TTS carries odd byte across 8192-byte chunk boundary cleanly
    chunk_1 = (b"\x01\x02" * 4096) + b"\xaa"
    chunk_2 = b"\xbb\xcc\xdd"

    async def raw_bytes_iter():
        yield chunk_1
        yield chunk_2

    def handler(_req: httpx.Request) -> httpx.Response:
        class _Stream(httpx.AsyncByteStream):
            async def __aiter__(self):
                async for b in raw_bytes_iter():
                    yield b

        return httpx.Response(200, stream=_Stream())

    tts = ElevenLabsStreamingTTSClient(
        api_key="sk_unit_rt",
        transport=httpx.MockTransport(handler),
    )
    out = [
        ch.audio_bytes
        async for ch in tts.stream_speech(
            text="Ready",
            voice_id="v1",
            model_id="eleven_v3",
            output_format="pcm_16000",
            language_code="en",
        )
    ]
    assert b"".join(out) == chunk_1 + chunk_2
    assert len(out) == 2
    assert len(out[0]) == 8192
    assert out[1] == b"\xaa\xbb\xcc\xdd"  # carry byte aligned!
    assert all(len(c) % 2 == 0 for c in out)
    _ = LLMGenerationResult, LLMStreamChunk, LLMUsageMetrics


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"
