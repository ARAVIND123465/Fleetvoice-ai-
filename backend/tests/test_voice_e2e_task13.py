"""AI Task 13: End-to-End Voice AI pipeline tests (mocked providers only).

These tests verify orchestration, language detection, memory continuity,
session isolation, real-world scenarios, and safe error envelopes without
requiring live Gemini or ElevenLabs API keys.
"""

import time
from collections.abc import Sequence

from fastapi.testclient import TestClient

from app.ai.llm.base import BaseLLMProvider, LLMGenerationResult, LLMMessage, LLMUsageMetrics
from app.core.config import Settings
from app.core.exceptions import LLMConfigurationError, LLMTimeoutError
from app.main import create_app


class _ScenarioMockLLM(BaseLLMProvider):
    """Deterministic mock LLM echoing safe scenario-aware logistics replies."""

    def __init__(self, *, mode: str = "normal") -> None:
        self._mode = mode

    def generate_reply(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> LLMGenerationResult:
        if self._mode == "unconfigured":
            raise LLMConfigurationError("GEMINI_API_KEY is not configured.")
        if self._mode == "timeout":
            raise LLMTimeoutError("Simulated Gemini timeout.")

        lowered = user_message.lower()
        history_text = " ".join(m.content for m in history)

        if "shipment id?" in lowered:
            if "SHP-4812" in history_text:
                text = "Your shipment ID is SHP-4812."
            else:
                text = "I do not have your shipment ID in this session yet."
        elif "where am i" in lowered:
            if "Salem" in history_text:
                text = "You reported that you are currently near Salem."
            else:
                text = "I do not have your current location in this session yet."
        elif "broken down" in lowered or "breakdown" in lowered or "பழுதாகி" in user_message:
            if "பழுதாகி" in user_message:
                text = "நீங்கள் பாதுகாப்பாக உள்ளீர்களா? உங்கள் shipment ID என்ன?"
            else:
                text = (
                    "First, are you safely stopped? Please share your shipment ID so I can "
                    "prepare a recovery plan pending dispatcher approval."
                )
        elif "delay" in lowered or "traffic" in lowered:
            text = (
                "Understood about the two-hour delay near Chennai to Bengaluru. "
                "Please share your shipment ID so I can propose a customer ETA update."
            )
        elif "waiting" in lowered or "warehouse" in lowered:
            text = (
                "I noted the three-hour warehouse wait. Please share the warehouse name "
                "and shipment ID so I can prepare an escalation proposal."
            )
        else:
            text = f"Recorded: {user_message}"

        return LLMGenerationResult(
            text=text,
            model="mock-gemini-2.5-flash",
            latency_ms=4,
            usage=LLMUsageMetrics(total_tokens=24),
        )


def _build_test_app(mode: str = "normal"):
    app = create_app(
        Settings(
            APP_ENV="test",
            GEMINI_API_KEY="",
            ELEVENLABS_API_KEY="",
            PUBLIC_VOICE_DEMO_ENABLED=False,
        )
    )
    app.state.chat_service._provider = _ScenarioMockLLM(mode=mode)
    return app


def test_five_real_world_conversation_scenarios_mocked() -> None:
    client = TestClient(_build_test_app("normal"))

    scenarios = [
        (
            "Hello, my truck has broken down near Salem.",
            "en-IN",
            "safely",
        ),
        (
            "I am travelling from Chennai to Bengaluru. "
            "Heavy traffic will delay my delivery by two hours.",
            "en-IN",
            "shipment ID",
        ),
        (
            "I have been waiting outside the warehouse for three hours.",
            "en-IN",
            "escalation",
        ),
        (
            "வணக்கம், என் லாரி சேலம் அருகில் பழுதாகிவிட்டது. எனக்கு உதவி வேண்டும்.",
            "ta-IN",
            "பாதுகாப்பாக",
        ),
        (
            "Naan Chennai-la irundhu Bengaluru poren. En vehicle breakdown aagiduchu.",
            "en-IN",
            "safely",
        ),
    ]

    for message, language, expected in scenarios:
        t0 = time.perf_counter()
        res = client.post(
            "/api/v1/ai/chat",
            json={"message": message, "language": language},
        )
        elapsed_ms = (time.perf_counter() - t0) * 1000
        assert res.status_code == 200, res.text
        assert expected in res.json()["response"]
        assert elapsed_ms < 2000


def test_multi_turn_memory_continuity_and_session_isolation() -> None:
    client = TestClient(_build_test_app("normal"))

    r1 = client.post("/api/v1/ai/chat", json={"message": "My name is Aravindhan."})
    assert r1.status_code == 200
    sess_a = r1.json()["session_id"]

    r2 = client.post(
        "/api/v1/ai/chat",
        json={"message": "My shipment ID is SHP-4812.", "session_id": sess_a},
    )
    assert r2.status_code == 200

    r3 = client.post(
        "/api/v1/ai/chat",
        json={"message": "I am currently near Salem.", "session_id": sess_a},
    )
    assert r3.status_code == 200

    q1 = client.post(
        "/api/v1/ai/chat",
        json={"message": "What is my shipment ID?", "session_id": sess_a},
    )
    assert q1.status_code == 200
    assert "SHP-4812" in q1.json()["response"]

    q2 = client.post(
        "/api/v1/ai/chat",
        json={"message": "Where am I currently?", "session_id": sess_a},
    )
    assert q2.status_code == 200
    assert "Salem" in q2.json()["response"]

    # New isolated session must NOT leak previous session information
    iso = client.post("/api/v1/ai/chat", json={"message": "What is my shipment ID?"})
    assert iso.status_code == 200
    assert iso.json()["session_id"] != sess_a
    assert "SHP-4812" not in iso.json()["response"]


def test_safe_error_handling_unconfigured_timeout_and_empty_input() -> None:
    unconf = TestClient(_build_test_app("unconfigured"))
    r_unconf = unconf.post("/api/v1/ai/chat", json={"message": "Hello"})
    assert r_unconf.status_code == 503
    assert r_unconf.json()["error"]["code"] == "LLM_NOT_CONFIGURED"

    timeout_client = TestClient(_build_test_app("timeout"))
    r_timeout = timeout_client.post("/api/v1/ai/chat", json={"message": "Hello"})
    assert r_timeout.status_code == 504
    assert r_timeout.json()["error"]["code"] == "LLM_TIMEOUT"

    normal = TestClient(_build_test_app("normal"))
    r_empty = normal.post("/api/v1/ai/chat", json={"message": ""})
    assert r_empty.status_code == 422
