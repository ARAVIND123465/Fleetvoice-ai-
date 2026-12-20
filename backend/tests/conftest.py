"""Shared pytest fixtures for FleetVoice AI API foundation tests."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def test_settings() -> Settings:
    """Provide clean isolated development settings for tests."""
    return Settings(
        APP_NAME="FleetVoice AI API",
        APP_ENV="development",
        APP_VERSION="0.1.0",
        API_V1_PREFIX="/api/v1",
        DEBUG=True,
        LOG_LEVEL="INFO",
        CORS_ORIGINS=["http://localhost:5173"],
    )


@pytest.fixture
def client(test_settings: Settings) -> TestClient:
    """Provide FastAPI TestClient over a fresh application factory instance."""
    application = create_app(test_settings)
    with TestClient(application) as test_client:
        yield test_client
