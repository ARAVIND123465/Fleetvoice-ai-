"""Application environment settings powered by Pydantic Settings V2."""

import json
from functools import lru_cache
from typing import Annotated, Any, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    """Typed runtime configuration loaded cleanly from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "FleetVoice AI API"
    APP_ENV: Literal["development", "staging", "production", "test"] = "development"
    APP_VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"
    DEBUG: bool = True
    HOST: str = "127.0.0.1"
    PORT: int = Field(default=8000, ge=1, le=65535)
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173"]
    )
    DOCS_ENABLED: bool | None = None

    # Database architecture: SQLAlchemy 2.0 (sync Psycopg 3 + async AsyncPG opt-in)
    DATABASE_ENABLED: bool = False
    DATABASE_URL: str | None = None
    DATABASE_POOL_SIZE: int = Field(default=5, ge=1, le=100)
    DATABASE_MAX_OVERFLOW: int = Field(default=10, ge=0, le=100)
    DATABASE_POOL_TIMEOUT: int = Field(default=30, ge=1, le=300)
    DATABASE_ECHO: bool = False
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = Field(default=5433, ge=1, le=65535)
    POSTGRES_DB: str = "fleetvoice_db"
    POSTGRES_USER: str = "fleetvoice_user"
    POSTGRES_PASSWORD: str = ""
    DB_POOL_SIZE: int = Field(default=5, ge=1, le=100)
    DB_MAX_OVERFLOW: int = Field(default=10, ge=0, le=100)
    DB_POOL_TIMEOUT: int = Field(default=30, ge=1, le=300)
    DB_POOL_RECYCLE: int = Field(default=1800, ge=60)
    DB_CONNECT_TIMEOUT: int = Field(default=3, ge=1, le=30)
    DB_ECHO: bool = False

    # Generative AI / Gemini LLM configuration (server-side only; never expose to frontend)
    GEMINI_API_KEY: str = Field(default="", repr=False)
    GEMINI_MODEL: str = "gemini-2.5-flash"
    LLM_TEMPERATURE: float = Field(default=0.3, ge=0.0, le=2.0)
    LLM_MAX_OUTPUT_TOKENS: int = Field(default=512, ge=32, le=4096)
    LLM_TIMEOUT_SECONDS: int = Field(default=30, ge=1, le=120)
    LLM_MAX_RETRIES: int = Field(default=2, ge=0, le=5)
    AI_MEMORY_MAX_MESSAGES: int = Field(default=20, ge=2, le=100)
    AI_MEMORY_TTL_SECONDS: int = Field(default=1800, ge=60, le=86400)
    AI_MAX_ACTIVE_SESSIONS: int = Field(default=500, ge=10, le=10000)
    AI_RATE_LIMIT_REQUESTS: int = Field(default=30, ge=1, le=1000)
    AI_RATE_LIMIT_WINDOW_SECONDS: int = Field(default=60, ge=1, le=3600)
    AI_MAX_MESSAGE_LENGTH: int = Field(default=2000, ge=50, le=10000)

    # ElevenLabs Speech-to-Text settings (server-side only; zero Sarvam dependencies)
    ELEVENLABS_API_KEY: str = Field(default="", repr=False)
    ELEVENLABS_BASE_URL: str = "https://api.elevenlabs.io"
    STT_PROVIDER: Literal["elevenlabs"] = "elevenlabs"
    STT_MODEL: str = "scribe_v3"
    STT_DEFAULT_LANGUAGE: str = "en-IN"
    STT_TIMEOUT_SECONDS: int = Field(default=30, ge=1, le=120)
    STT_MAX_RETRIES: int = Field(default=1, ge=0, le=5)
    STT_MAX_AUDIO_SIZE_MB: int = Field(default=10, ge=1, le=50)
    STT_MAX_AUDIO_DURATION_SECONDS: int = Field(default=30, ge=1, le=120)
    STT_MAX_CONCURRENT_REQUESTS: int = Field(default=2, ge=1, le=20)
    STT_RATE_LIMIT_REQUESTS: int = Field(default=15, ge=1, le=500)
    STT_RATE_LIMIT_WINDOW_SECONDS: int = Field(default=60, ge=1, le=3600)
    STT_MONTHLY_ESTIMATED_SECONDS_BUDGET: int = Field(default=3600, ge=30, le=100000)
    STT_ENABLE_LOGGING: bool | None = None

    # ElevenLabs Text-to-Speech settings (server-side only; never expose to frontend)
    TTS_PROVIDER: Literal["elevenlabs"] = "elevenlabs"
    TTS_MODEL: str = "eleven_v3"
    TTS_VOICE_ID: str = ""
    TTS_VOICE_LOGISTICS_ID: str = ""
    TTS_VOICE_DRIVER_ID: str = ""
    TTS_VOICE_FLEET_OPS_ID: str = ""
    TTS_VOICE_CUSTOMER_ID: str = ""
    TTS_OUTPUT_FORMAT: str = "mp3_44100_128"
    TTS_DEFAULT_LANGUAGE: str = "en-IN"
    TTS_TIMEOUT_SECONDS: int = Field(default=30, ge=1, le=120)
    TTS_MAX_RETRIES: int = Field(default=1, ge=0, le=5)
    TTS_MAX_TEXT_LENGTH: int = Field(default=1000, ge=50, le=5000)
    TTS_MAX_CONCURRENT_REQUESTS: int = Field(default=2, ge=1, le=20)
    TTS_RATE_LIMIT_REQUESTS: int = Field(default=15, ge=1, le=500)
    TTS_RATE_LIMIT_WINDOW_SECONDS: int = Field(default=60, ge=1, le=3600)
    TTS_DAILY_CHARACTER_BUDGET: int = Field(default=2000, ge=100, le=1000000)
    TTS_MAX_AUDIO_RESPONSE_BYTES: int = Field(default=5242880, ge=10240, le=20971520)
    TTS_ENABLE_LOGGING: bool | None = None
    TTS_VOICE_CACHE_TTL_SECONDS: int = Field(default=300, ge=10, le=3600)

    # Real-time WebSocket Voice Streaming & VAD settings (disabled outside dev opt-in)
    REALTIME_VOICE_ENABLED: bool = False
    REALTIME_STT_PROVIDER: Literal["elevenlabs"] = "elevenlabs"
    REALTIME_STT_MODEL: str = "scribe_v3_live"
    REALTIME_TTS_MODEL: str = "eleven_v3"
    REALTIME_TTS_OUTPUT_FORMAT: str = "pcm_16000"
    REALTIME_AUDIO_FORMAT: str = "pcm_16000"
    REALTIME_SAMPLE_RATE: int = Field(default=16000, ge=8000, le=48000)
    REALTIME_AUDIO_CHANNELS: int = Field(default=1, ge=1, le=2)
    REALTIME_AUDIO_CHUNK_MS: int = Field(default=100, ge=20, le=500)
    REALTIME_COMMIT_STRATEGY: Literal["vad", "manual"] = "vad"
    VAD_SILENCE_THRESHOLD_SECONDS: float = Field(default=1.5, ge=0.2, le=3.0)
    REALTIME_MAX_SESSION_SECONDS: int = Field(default=120, ge=15, le=900)
    REALTIME_MAX_TURN_SECONDS: int = Field(default=30, ge=5, le=120)
    REALTIME_IDLE_TIMEOUT_SECONDS: int = Field(default=15, ge=5, le=120)
    REALTIME_MAX_CONCURRENT_SESSIONS: int = Field(default=1, ge=1, le=20)
    REALTIME_MAX_TURNS: int = Field(default=6, ge=1, le=50)
    REALTIME_MAX_BUFFER_BYTES: int = Field(default=524288, ge=32768, le=5242880)
    REALTIME_DAILY_AUDIO_SECONDS_BUDGET: int = Field(default=1800, ge=30, le=100000)
    REALTIME_DAILY_CHARACTER_BUDGET: int = Field(default=4000, ge=100, le=1000000)
    REALTIME_CLIENT_RATE_LIMIT: int = Field(default=10, ge=1, le=200)
    REALTIME_CLIENT_RATE_WINDOW_SECONDS: int = Field(default=60, ge=10, le=3600)
    REALTIME_SESSION_TOKEN_TTL_SECONDS: int = Field(default=120, ge=30, le=600)
    REALTIME_SESSION_SECRET: str = Field(default="", repr=False)

    # Multilingual Voice Intelligence & Language Detection settings
    DEFAULT_LANGUAGE: str = "en-IN"
    SUPPORTED_LANGUAGES: list[str] = Field(
        default_factory=lambda: ["en-IN", "ta-IN", "hi-IN", "kn-IN"]
    )
    AUTO_LANGUAGE_DETECTION: bool = True
    CODE_SWITCHING_ENABLED: bool = True
    LANGUAGE_SWITCH_CONFIRMATION: bool = True
    REALTIME_MULTILINGUAL_MODE: bool = False
    MULTILINGUAL_TTS_MODEL: str = "eleven_v3"

    # Public "Let's Talk" Voice AI Demo safeguards (strictly disabled by default)
    PUBLIC_VOICE_DEMO_ENABLED: bool = False
    DEMO_MAX_SESSION_SECONDS: int = Field(default=120, ge=30, le=600)
    DEMO_MAX_TURNS: int = Field(default=6, ge=1, le=30)
    DEMO_MAX_CONCURRENT_SESSIONS: int = Field(default=1, ge=1, le=20)
    DEMO_MAX_SESSIONS_PER_IP_PER_HOUR: int = Field(default=3, ge=1, le=100)
    DEMO_DAILY_SESSION_LIMIT: int = Field(default=20, ge=1, le=1000)
    DEMO_MAX_TURN_SECONDS: int = Field(default=30, ge=5, le=120)
    DEMO_IDLE_TIMEOUT_SECONDS: int = Field(default=20, ge=5, le=120)
    DEMO_SESSION_TOKEN_TTL_SECONDS: int = Field(default=180, ge=30, le=600)
    DEMO_ALLOWED_ORIGINS: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])
    DEMO_DAILY_AUDIO_SECONDS_BUDGET: int = Field(default=900, ge=30, le=100000)
    DEMO_DAILY_CHARACTER_BUDGET: int = Field(default=3000, ge=100, le=500000)
    DEMO_SESSION_SECRET: str = Field(default="", repr=False)

    # LangGraph Agentic AI Architecture (planning & human-approval foundation)
    AGENT_ENGINE_ENABLED: bool = False
    AGENT_ENGINE_PROVIDER: Literal["langgraph"] = "langgraph"
    AGENT_MAX_GRAPH_STEPS: int = Field(default=15, ge=5, le=50)
    AGENT_TIMEOUT_SECONDS: int = Field(default=30, ge=5, le=120)
    AGENT_MAX_HISTORY_MESSAGES: int = Field(default=20, ge=2, le=100)
    AGENT_CHECKPOINT_ENABLED: bool = True
    AGENT_MAX_CONCURRENT_RUNS: int = Field(default=2, ge=1, le=20)
    AGENT_TOOL_EXECUTION_ENABLED: bool = False
    AGENT_REQUIRE_APPROVAL: bool = True
    AGENT_MAX_ACTIVE_RUNS: int = Field(default=200, ge=10, le=5000)
    AGENT_SESSION_TTL_SECONDS: int = Field(default=1800, ge=60, le=86400)

    # Advanced Conversation Memory & Context Management (in-process only; no DB in Task 09)
    MEMORY_ENABLED: bool = True
    MEMORY_MAX_RECENT_MESSAGES: int = Field(default=12, ge=2, le=100)
    MEMORY_MAX_CONTEXT_TOKENS: int = Field(default=6000, ge=500, le=32000)
    MEMORY_SUMMARY_MAX_TOKENS: int = Field(default=500, ge=100, le=4000)
    MEMORY_SUMMARY_TRIGGER_TOKENS: int = Field(default=4000, ge=200, le=28000)
    MEMORY_SESSION_TTL_SECONDS: int = Field(default=1800, ge=60, le=86400)
    MEMORY_MAX_SESSIONS: int = Field(default=100, ge=10, le=5000)
    MEMORY_MAX_ENTITIES_PER_SESSION: int = Field(default=50, ge=5, le=500)
    MEMORY_MAX_MESSAGE_CHARACTERS: int = Field(default=4000, ge=200, le=20000)
    MEMORY_SUMMARIZATION_ENABLED: bool = True
    MEMORY_PERSISTENCE_ENABLED: bool = False

    # Human-in-the-Loop Approval & Escalation System (simulation-only; no real dispatch)
    HUMAN_APPROVAL_ENABLED: bool = True
    APPROVAL_EXECUTION_MODE: Literal["simulation"] = "simulation"
    APPROVAL_DEFAULT_TTL_SECONDS: int = Field(default=900, ge=30, le=86400)
    APPROVAL_MAX_PENDING_PER_SESSION: int = Field(default=10, ge=1, le=100)
    APPROVAL_MAX_CONCURRENT_EXECUTIONS: int = Field(default=2, ge=1, le=20)
    APPROVAL_ESCALATION_ENABLED: bool = True
    APPROVAL_ESCALATION_AFTER_SECONDS: int = Field(default=300, ge=10, le=86400)
    APPROVAL_AUTO_APPROVE_ENABLED: bool = False
    APPROVAL_EXTERNAL_EXECUTION_ENABLED: bool = False
    APPROVAL_AUDIT_ENABLED: bool = True
    APPROVAL_REQUIRE_REJECTION_REASON: bool = True
    APPROVAL_REQUIRE_REVISION_REASON: bool = True
    APPROVAL_DEV_REVIEWER_SECRET: str = Field(default="", repr=False)
    APPROVAL_DEV_REVIEWER_TTL_SECONDS: int = Field(default=1800, ge=60, le=14400)
    APPROVAL_MAX_AUDIT_EVENTS: int = Field(default=1000, ge=50, le=20000)
    APPROVAL_MAX_NOTIFICATIONS: int = Field(default=500, ge=50, le=10000)

    @field_validator("API_V1_PREFIX")
    @classmethod
    def normalize_api_prefix(cls, value: str) -> str:
        """Ensure API prefix always starts with a leading slash and no trailing slash."""
        stripped = value.strip()
        if not stripped.startswith("/"):
            stripped = f"/{stripped}"
        return stripped.rstrip("/") or "/api/v1"

    @field_validator("CORS_ORIGINS", "DEMO_ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        """Parse comma-separated strings or JSON arrays and reject unsafe wildcards."""
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                parsed = json.loads(raw)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON must be a list of origin strings.")
                origins = [str(item).strip() for item in parsed if str(item).strip()]
            else:
                origins = [item.strip() for item in raw.split(",") if item.strip()]
        elif isinstance(value, list):
            origins = [str(item).strip() for item in value if str(item).strip()]
        else:
            raise ValueError("CORS_ORIGINS must be a list or comma-separated string.")

        if "*" in origins:
            raise ValueError("Wildcard '*' origin is disallowed for credentialed CORS.")
        return origins

    @field_validator("SUPPORTED_LANGUAGES", mode="before")
    @classmethod
    def parse_supported_languages(cls, value: Any) -> list[str]:
        """Parse comma-separated strings or JSON arrays of application BCP-47 tags."""
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return ["en-IN"]
            if raw.startswith("["):
                parsed = json.loads(raw)
                if not isinstance(parsed, list):
                    raise ValueError("SUPPORTED_LANGUAGES JSON must be a list of strings.")
                items = [str(item).strip() for item in parsed if str(item).strip()]
            else:
                items = [item.strip() for item in raw.split(",") if item.strip()]
        elif isinstance(value, list):
            items = [str(item).strip() for item in value if str(item).strip()]
        else:
            raise ValueError("SUPPORTED_LANGUAGES must be a list or comma-separated string.")
        return list(dict.fromkeys(items)) or ["en-IN"]

    @model_validator(mode="after")
    def validate_memory_budgets(self) -> "Settings":
        """Ensure summary trigger and summary budget stay coherently within context budget."""
        if self.MEMORY_SUMMARY_TRIGGER_TOKENS > self.MEMORY_MAX_CONTEXT_TOKENS:
            raise ValueError(
                "MEMORY_SUMMARY_TRIGGER_TOKENS must not exceed MEMORY_MAX_CONTEXT_TOKENS."
            )
        if self.MEMORY_SUMMARY_MAX_TOKENS >= self.MEMORY_MAX_CONTEXT_TOKENS:
            raise ValueError(
                "MEMORY_SUMMARY_MAX_TOKENS must be smaller than MEMORY_MAX_CONTEXT_TOKENS."
            )
        if self.APPROVAL_AUTO_APPROVE_ENABLED:
            raise ValueError("APPROVAL_AUTO_APPROVE_ENABLED must remain false in AI Task 12.")
        if self.APPROVAL_EXTERNAL_EXECUTION_ENABLED:
            raise ValueError(
                "APPROVAL_EXTERNAL_EXECUTION_ENABLED must remain false in simulation mode."
            )
        if self.APPROVAL_ESCALATION_AFTER_SECONDS > self.APPROVAL_DEFAULT_TTL_SECONDS:
            raise ValueError(
                "APPROVAL_ESCALATION_AFTER_SECONDS must not exceed APPROVAL_DEFAULT_TTL_SECONDS."
            )
        return self

    @property
    def docs_enabled(self) -> bool:
        """Expose Swagger/ReDoc only when explicitly enabled or in non-production environments."""
        if self.DOCS_ENABLED is not None:
            return self.DOCS_ENABLED
        return self.APP_ENV != "production"

    @property
    def sqlalchemy_database_url(self) -> URL | str:
        """Return configured DATABASE_URL or build a safely escaped Psycopg 3 URL."""
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return URL.create(
            drivername="postgresql+psycopg",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD or None,
            host=self.POSTGRES_HOST,
            port=self.POSTGRES_PORT,
            database=self.POSTGRES_DB,
        )

    @property
    def async_sqlalchemy_database_url(self) -> URL | str:
        """Return async SQLAlchemy URL (AsyncPG for PostgreSQL, aiosqlite for SQLite)."""
        if self.DATABASE_URL:
            raw = self.DATABASE_URL.strip()
            if raw.startswith("postgresql+psycopg://"):
                return raw.replace("postgresql+psycopg://", "postgresql+asyncpg://", 1)
            if raw.startswith("postgresql://"):
                return raw.replace("postgresql://", "postgresql+asyncpg://", 1)
            if raw.startswith("postgres://"):
                return raw.replace("postgres://", "postgresql+asyncpg://", 1)
            if raw.startswith("sqlite+pysqlite://"):
                return raw.replace("sqlite+pysqlite://", "sqlite+aiosqlite://", 1)
            if raw.startswith("sqlite://"):
                return raw.replace("sqlite://", "sqlite+aiosqlite://", 1)
            return raw
        return URL.create(
            drivername="postgresql+asyncpg",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD or None,
            host=self.POSTGRES_HOST,
            port=self.POSTGRES_PORT,
            database=self.POSTGRES_DB,
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached runtime settings instance."""
    return Settings()
