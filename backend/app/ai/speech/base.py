"""Provider-agnostic Speech-to-Text domain models and abstract interface."""

from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class STTWordTimestamp:
    """Optional word-level timing returned only when explicitly requested."""

    text: str
    start_seconds: float | None = None
    end_seconds: float | None = None


@dataclass(frozen=True)
class STTResult:
    """Normalized internal transcription output independent of vendor response shape."""

    transcript: str
    detected_language_code: str | None
    language_probability: float | None
    provider: str
    model: str
    latency_ms: int
    words: tuple[STTWordTimestamp, ...] = ()


class BaseSTTProvider(ABC):
    """Abstract base interface enabling interchangeable Speech-to-Text engines."""

    provider_name: str

    @abstractmethod
    async def transcribe(
        self,
        *,
        audio_bytes: bytes,
        filename: str,
        content_type: str,
        language_code: str | None,
        request_timestamps: bool = False,
    ) -> STTResult:
        """Convert uploaded audio bytes into normalized transcription text and metadata."""


@dataclass(frozen=True)
class TTSSynthesisResult:
    """Normalized internal Text-to-Speech output independent of vendor SDK shapes."""

    audio_bytes: bytes
    content_type: str
    output_format: str
    provider: str
    model: str
    voice_id: str
    character_count: int
    estimated_credits: float
    latency_ms: int


class BaseTTSProvider(ABC):
    """Abstract base interface enabling interchangeable Text-to-Speech engines."""

    provider_name: str

    @abstractmethod
    async def synthesize(
        self,
        *,
        text: str,
        voice_id: str,
        model_id: str,
        output_format: str,
        language_code: str | None,
    ) -> TTSSynthesisResult:
        """Generate synthesized audio bytes from speech-normalized text."""

    async def fetch_account_voice_ids(self) -> set[str] | None:
        """Return account-enabled provider voice IDs, or None when unavailable."""
        return None
