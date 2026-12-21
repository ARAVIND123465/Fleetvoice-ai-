"""Pydantic V2 schemas for Speech-to-Text transcription and Speech-to-LLM responses."""

from pydantic import BaseModel, Field

from app.schemas.agent import AgentSanitizedVoiceMetadata
from app.schemas.language import MultilingualMetadata


class WordTimingSchema(BaseModel):
    """Optional word-level timestamp metadata returned when requested."""

    text: str
    start_seconds: float | None = None
    end_seconds: float | None = None


class TranscriptionResponse(BaseModel):
    """Normalized ElevenLabs transcription response excluding raw vendor blobs."""

    transcript: str
    language: str = Field(..., examples=["en-IN", "ta-IN", "hi-IN", "kn-IN"])
    provider: str = Field(..., examples=["elevenlabs"])
    model: str = Field(..., examples=["scribe_v3"])
    latency_ms: int
    request_id: str
    duration_seconds: float | None = None
    language_probability: float | None = Field(
        default=None,
        description="Language detection probability (0.0-1.0), NOT transcript accuracy.",
    )
    words: list[WordTimingSchema] | None = None
    multilingual: MultilingualMetadata | None = None


class SpeechChatResponse(BaseModel):
    """Combined Speech-to-Text + Gemini conversation response payload."""

    session_id: str
    transcript: str
    response: str
    language: str
    stt_provider: str
    llm_provider: str = "gemini"
    latency_ms: int
    request_id: str
    duration_seconds: float | None = None
    language_probability: float | None = None
    multilingual: MultilingualMetadata | None = None
    agent: AgentSanitizedVoiceMetadata | None = None
    disclaimer: str = (
        "Operational guidance only — no real fleet dispatch or database mutation was executed."
    )


class TTSSynthesizeRequest(BaseModel):
    """Validated JSON request body for Text-to-Speech synthesis."""

    text: str = Field(..., description="Text message to convert into spoken audio.")
    language: str = Field(default="en-IN", max_length=32)
    voice_profile: str | None = Field(default=None, max_length=64)


class VoiceProfileSummary(BaseModel):
    """Publicly safe application voice profile descriptor excluding private account details."""

    profile_id: str
    display_name: str
    description: str
    supported_languages: list[str]
    availability: str


class VoicesListResponse(BaseModel):
    """Approved application voice profiles returned by GET /api/v1/ai/speech/voices."""

    provider: str
    model: str
    voices: list[VoiceProfileSummary]


class VoicePipelineLatencies(BaseModel):
    """Monotonic timing breakdown across the Speech -> LLM -> TTS pipeline stages."""

    audio_validation_ms: int
    stt_ms: int
    llm_ms: int
    text_normalization_ms: int
    tts_ms: int
    total_ms: int


class VoiceConversationResponse(BaseModel):
    """Complete Speech -> Gemini -> TTS response with graceful partial audio fallback."""

    session_id: str
    transcript: str
    response: str
    language: str
    audio_available: bool
    audio_base64: str | None = None
    audio_mime_type: str | None = None
    tts_error_code: str | None = None
    stt_provider: str
    llm_provider: str = "gemini"
    tts_provider: str | None = None
    voice_profile: str | None = None
    latency_ms: int
    latencies: VoicePipelineLatencies
    request_id: str
    duration_seconds: float | None = None
    language_probability: float | None = None
    multilingual: MultilingualMetadata | None = None
    agent: AgentSanitizedVoiceMetadata | None = None
    disclaimer: str = (
        "Operational guidance only — no real fleet dispatch or database mutation was executed. "
        "Audio is returned bounded in memory (~33% Base64 size overhead) and is not persisted."
    )
