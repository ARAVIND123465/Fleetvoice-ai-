"""Tests for application initialization, root status, and health/readiness endpoints."""

from fastapi.testclient import TestClient


def test_app_docs_available_in_development(client: TestClient) -> None:
    """OpenAPI schema, Swagger UI, and ReDoc should be exposed in development."""
    assert client.get("/openapi.json").status_code == 200
    assert client.get("/docs").status_code == 200
    assert client.get("/redoc").status_code == 200


def test_root_endpoint(client: TestClient) -> None:
    """Root endpoint identifies the API name, version, and running state."""
    resp = client.get("/")
    assert resp.status_code == 200
    assert resp.json() == {
        "service": "FleetVoice AI API",
        "version": "0.1.0",
        "status": "running",
    }
    assert "x-request-id" in resp.headers


def test_health_endpoint(client: TestClient) -> None:
    """Basic health check distinguishes unconfigured vs configured unverified keys."""
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.json() == {
        "status": "healthy",
        "service": "FleetVoice AI API",
        "version": "0.1.0",
        "environment": "development",
        "llm_provider": {
            "provider": "gemini",
            "model": "gemini-2.5-flash",
            "configured": False,
            "connectivity_verified": False,
            "status": "not_configured",
        },
        "stt_provider": {
            "provider": "elevenlabs",
            "model": "scribe_v3",
            "configured": False,
            "connectivity_verified": False,
            "status": "not_configured",
            "supported_formats": ["flac", "m4a", "mp3", "ogg", "wav", "webm"],
            "max_duration_seconds": 30,
        },
        "tts_provider": {
            "provider": "elevenlabs",
            "model": "eleven_v3",
            "output_format": "mp3_44100_128",
            "configured": False,
            "voice_configured": False,
            "connectivity_verified": False,
            "status": "not_configured",
        },
        "realtime_voice": {
            "enabled": False,
            "stt_model": "scribe_v3_live",
            "tts_model": "eleven_v3",
            "audio_format": "pcm_16000",
            "connectivity_verified": False,
            "status": "disabled",
        },
    }


def test_liveness_endpoint(client: TestClient) -> None:
    """Liveness endpoint confirms active HTTP process responsiveness."""
    resp = client.get("/api/v1/health/live")
    assert resp.status_code == 200
    assert resp.json() == {
        "status": "alive",
        "service": "FleetVoice AI API",
        "version": "0.1.0",
    }


def test_readiness_endpoint_probes_postgres_and_reports_unconfigured_infra(
    client: TestClient,
    monkeypatch,
) -> None:
    """Readiness probe checks PostgreSQL and reports Redis/Celery as not configured."""
    monkeypatch.setattr(
        "app.api.v1.endpoints.health.check_database_connectivity",
        lambda: (False, "PostgreSQL connection unavailable (OperationalError)."),
    )
    resp = client.get("/api/v1/health/ready")
    assert resp.status_code == 503
    body = resp.json()
    assert body["status"] == "not_ready"
    assert body["ready"] is False
    assert body["dependencies"] == {
        "postgresql": "unhealthy",
        "redis": "not_configured",
        "celery": "not_configured",
    }
