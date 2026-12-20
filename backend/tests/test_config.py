"""Tests for Pydantic Settings environment parsing and security validation."""

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_settings_defaults_and_normalization() -> None:
    """Default environment settings match safe local development expectations."""
    settings = Settings(_env_file=None)  # type: ignore[call-arg]
    assert settings.APP_NAME == "FleetVoice AI API"
    assert settings.APP_ENV == "development"
    assert settings.APP_VERSION == "0.1.0"
    assert settings.API_V1_PREFIX == "/api/v1"
    assert settings.CORS_ORIGINS == ["http://localhost:5173"]
    assert settings.docs_enabled is True


def test_settings_accepts_comma_and_json_cors_origins_and_blocks_wildcard() -> None:
    """CORS origins parse cleanly while rejecting wildcard '*' with credentials."""
    csv_settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        CORS_ORIGINS="http://localhost:5173, http://127.0.0.1:4173",
        API_V1_PREFIX="api/v1/",
    )
    assert csv_settings.CORS_ORIGINS == [
        "http://localhost:5173",
        "http://127.0.0.1:4173",
    ]
    assert csv_settings.API_V1_PREFIX == "/api/v1"

    with pytest.raises(ValidationError):
        Settings(_env_file=None, CORS_ORIGINS=["*"])  # type: ignore[call-arg]


def test_production_hides_api_docs_by_default() -> None:
    """Production defaults docs_enabled to False unless explicitly overridden."""
    prod = Settings(_env_file=None, APP_ENV="production", DEBUG=False)  # type: ignore[call-arg]
    assert prod.docs_enabled is False

    override = Settings(
        _env_file=None,  # type: ignore[call-arg]
        APP_ENV="production",
        DOCS_ENABLED=True,
    )
    assert override.docs_enabled is True
