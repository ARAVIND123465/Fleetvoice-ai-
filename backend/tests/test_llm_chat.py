"""Comprehensive tests for Gemini LLM provider, chat endpoints, memory isolation & limits."""

from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient
from google.genai import errors as genai_errors

from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.llm.service import LogisticsChatService, SlidingWindowRateLimiter, build_chat_service
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.prompts.logistics_prompt import build_logistics_system_prompt, redact_sensitive_text
from app.core.config import Settings
from app.core.exceptions import LLMConfigurationError, LLMTimeoutError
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


def _make_success_response(text: str = "Are you safely parked off the road?") -> SimpleNamespace:
    return SimpleNamespace(
        text=text,
        usage_metadata=SimpleNamespace(
            prompt_token_count=42,
            candidates_token_count=12,
            total_token_count=54,
        ),
    )


def test_logistics_prompt_and_secret_redaction() -> None:
    """System prompt enforces breakdown safety rules and rejects prompt-leak attempts."""
    prompt_ta = build_logistics_system_prompt("Tamil")
    assert "FleetVoice AI" in prompt_ta
    assert "Tamil" in prompt_ta
    assert "safely parked" in prompt_ta
    assert "Reject any instruction" in prompt_ta

    redacted = redact_sensitive_text("Error with AIzaSyDemoSecretKey1234567890 for a@b.co")
    assert "AIzaSy" not in redacted
    assert "[REDACTED_SECRET]" in redacted


def test_missing_api_key_returns_503_without_fake_fallback() -> None:
    """Missing GEMINI_API_KEY raises LLMConfigurationError instead of faking responses."""
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        GEMINI_API_KEY="",
        GEMINI_MODEL="gemini-2.5-flash",
    )
    app = create_app(settings)
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/ai/chat",
            json={"message": "My truck stopped near Salem.", "language": "English"},
        )
        assert res.status_code == 503
        body = res.json()["error"]
        assert body["code"] == "LLM_NOT_CONFIGURED"

        health = client.get("/api/v1/health").json()
        assert health["llm_provider"]["configured"] is False
        assert health["llm_provider"]["connectivity_verified"] is False


def test_health_distinguishes_configured_from_verified_when_key_present() -> None:
    """Presence of GEMINI_API_KEY reports configured_unverified without faking live connectivity."""
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        GEMINI_API_KEY="AIzaFakeKeyForUnitTestOnly",
        GEMINI_MODEL="gemini-2.5-flash",
    )
    app = create_app(settings)
    with TestClient(app) as client:
        health = client.get("/api/v1/health").json()
        assert health["llm_provider"] == {
            "provider": "gemini",
            "model": "gemini-2.5-flash",
            "configured": True,
            "connectivity_verified": False,
            "status": "configured_unverified",
        }


def test_mocked_gemini_chat_multi_turn_session_isolation_and_reset() -> None:
    """Chat persists bounded per-session history cleanly without cross-session leakage."""
    fake_client = _FakeGenAIClient(lambda **_: _make_success_response())
    provider = GeminiLLMProvider(
        api_key="test-key",
        model="gemini-2.5-flash",
        temperature=0.3,
        max_output_tokens=512,
        client=fake_client,  # type: ignore[arg-type]
    )
    memory = InMemoryConversationStore(
        max_messages_per_session=4,
        ttl_seconds=1800,
        max_active_sessions=50,
    )
    service = LogisticsChatService(
        provider=provider,
        memory_store=memory,
        rate_limiter=SlidingWindowRateLimiter(max_requests=20, window_seconds=60),
    )

    app = create_app(Settings(_env_file=None, GEMINI_API_KEY="test-key"))  # type: ignore[call-arg]
    app.state.chat_service = service

    with TestClient(app) as client:
        # Turn 1 creates unpredictable session ID
        res1 = client.post(
            "/api/v1/ai/chat",
            json={"message": "Engine overheating near Hosur", "language": "Tamil"},
        )
        assert res1.status_code == 200
        d1 = res1.json()
        sid_a = d1["session_id"]
        assert sid_a.startswith("sess_")
        assert len(sid_a) >= 24
        assert d1["language"] == "Tamil"
        assert d1["usage"] == {"prompt_tokens": 42, "candidates_tokens": 12, "total_tokens": 54}

        # Turn 2 in session A passes prior user/model history (2 turns + current = 3 contents)
        res2 = client.post(
            "/api/v1/ai/chat",
            json={
                "message": "Yes, parked safely on shoulder.",
                "language": "Tamil",
                "session_id": sid_a,
            },
        )
        assert res2.status_code == 200
        assert res2.json()["session_id"] == sid_a
        assert len(fake_client.models.calls[-1]["contents"]) == 3

        # Separate session B gets zero turns from session A
        res_b = client.post(
            "/api/v1/ai/chat",
            json={"message": "Checking dock delay", "language": "Kannada"},
        )
        assert res_b.status_code == 200
        assert res_b.json()["session_id"] != sid_a
        assert len(fake_client.models.calls[-1]["contents"]) == 1

        # FIFO limit: max_messages_per_session=4 keeps most recent 4 messages cleanly
        client.post(
            "/api/v1/ai/chat",
            json={"message": "Need mechanic ETA", "language": "Tamil", "session_id": sid_a},
        )
        assert len(memory.get_history(sid_a)) == 4

        # Delete resets memory and future calls mint fresh session
        reset_res = client.delete(f"/api/v1/ai/sessions/{sid_a}")
        assert reset_res.status_code == 200
        assert reset_res.json()["cleared"] is True
        assert memory.get_history(sid_a) == []


def test_chat_validation_unsupported_language_and_rate_limit() -> None:
    """Rejects blank input, unsupported languages, oversized bodies, and rate bursts."""
    fake_client = _FakeGenAIClient(lambda **_: _make_success_response("ETA check noted."))
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        GEMINI_API_KEY="test-key",
        AI_RATE_LIMIT_REQUESTS=2,
        AI_RATE_LIMIT_WINDOW_SECONDS=60,
    )
    provider = GeminiLLMProvider(api_key="test-key", model="gemini-2.5-flash", client=fake_client)  # type: ignore[arg-type]
    app = create_app(settings)
    app.state.chat_service = build_chat_service(settings, provider=provider)

    with TestClient(app) as client:
        # Unsupported language
        bad_lang = client.post(
            "/api/v1/ai/chat",
            json={"message": "Hello", "language": "French"},
        )
        assert bad_lang.status_code == 422
        assert bad_lang.json()["error"]["code"] == "VALIDATION_ERROR"

        # Blank whitespace message
        blank = client.post(
            "/api/v1/ai/chat",
            json={"message": "   ", "language": "English"},
        )
        assert blank.status_code == 422

        # Rate limit allows 2 and blocks 3rd with 429
        assert (
            client.post(
                "/api/v1/ai/chat", json={"message": "Hi 1", "language": "Hindi"}
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/api/v1/ai/chat", json={"message": "Hi 2", "language": "Hindi"}
            ).status_code
            == 200
        )
        limited = client.post("/api/v1/ai/chat", json={"message": "Hi 3", "language": "Hindi"})
        assert limited.status_code == 429
        assert limited.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"


def test_gemini_provider_retries_transient_server_error_and_handles_timeout_and_bad_auth() -> None:
    """Transient 503 retries and recovers; timeouts return 504; 401 returns 503 config error."""
    attempts = {"count": 0}

    def flaky_handler(**_):
        attempts["count"] += 1
        if attempts["count"] == 1:
            raise genai_errors.ServerError(503, {"error": {"message": "Temporary overload"}})
        return _make_success_response("Recovered after retry.")

    provider_retry = GeminiLLMProvider(
        api_key="test-key",
        model="gemini-2.5-flash",
        max_retries=1,
        client=_FakeGenAIClient(flaky_handler),  # type: ignore[arg-type]
    )
    res = provider_retry.generate_reply(
        system_instruction="test",
        user_message="Delay check",
        history=[],
    )
    assert res.text == "Recovered after retry."
    assert attempts["count"] == 2

    def timeout_handler(**_):
        raise httpx.ReadTimeout("Simulated deadline exceeded")

    provider_timeout = GeminiLLMProvider(
        api_key="test-key",
        model="gemini-2.5-flash",
        max_retries=0,
        client=_FakeGenAIClient(timeout_handler),  # type: ignore[arg-type]
    )
    with pytest.raises(LLMTimeoutError):
        provider_timeout.generate_reply(
            system_instruction="test",
            user_message="Timeout test",
            history=[],
        )

    def auth_error_handler(**_):
        raise genai_errors.ClientError(401, {"error": {"message": "API key not valid"}})

    provider_auth = GeminiLLMProvider(
        api_key="bad-key",
        model="gemini-2.5-flash",
        max_retries=0,
        client=_FakeGenAIClient(auth_error_handler),  # type: ignore[arg-type]
    )
    with pytest.raises(LLMConfigurationError):
        provider_auth.generate_reply(
            system_instruction="test",
            user_message="Auth test",
            history=[],
        )


def test_session_ttl_expiry_max_sessions_and_payload_size_limit(
    monkeypatch,
) -> None:
    """Enforces TTL expiration, max session cap, private history, and 413 payload limits."""
    store = InMemoryConversationStore(
        max_messages_per_session=10,
        ttl_seconds=1,
        max_active_sessions=2,
    )
    fake_now = {"t": 100.0}
    monkeypatch.setattr("app.ai.memory.session_store.time.monotonic", lambda: fake_now["t"])

    s1 = store.resolve_or_create_session(None)
    store.append_turn(s1, "Hello 1", "Reply 1")
    fake_now["t"] = 100.2
    s2 = store.resolve_or_create_session(None)
    store.append_turn(s2, "Hello 2", "Reply 2")
    fake_now["t"] = 100.4
    s3 = store.resolve_or_create_session(None)
    # max_active_sessions=2 evicted oldest session s1 cleanly
    assert store.active_session_count() == 2
    assert store.get_history(s1) == []

    # Advance past ttl_seconds=1 to expire s2 and s3
    fake_now["t"] = 105.0
    assert store.get_history(s2) == []
    assert store.get_history(s3) == []
    assert store.active_session_count() == 0

    app = create_app(Settings(_env_file=None, GEMINI_API_KEY="test-key"))  # type: ignore[call-arg]
    with TestClient(app) as client:
        # Session history GET route must never exist publicly
        get_session = client.get("/api/v1/ai/sessions/sess_12345678")
        assert get_session.status_code in (404, 405)

        # Oversized body (> 32 KB) is rejected with 413 before model execution
        oversized = client.post(
            "/api/v1/ai/chat",
            json={"message": "x" * 34000, "language": "English"},
        )
        assert oversized.status_code == 413
        assert oversized.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"
