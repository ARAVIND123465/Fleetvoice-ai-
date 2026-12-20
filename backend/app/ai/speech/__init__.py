"""Speech-to-Text and Text-to-Speech package exports."""

from app.ai.speech.audio_response import (
    ValidatedAudioOutput,
    encode_audio_base64,
    validate_generated_audio,
)
from app.ai.speech.audio_validator import (
    ENABLED_AUDIO_FORMATS,
    ValidatedAudioFile,
    validate_audio_bytes,
)
from app.ai.speech.base import (
    BaseSTTProvider,
    BaseTTSProvider,
    STTResult,
    STTWordTimestamp,
    TTSSynthesisResult,
)
from app.ai.speech.elevenlabs_stt import ElevenLabsSTTProvider
from app.ai.speech.elevenlabs_tts import ElevenLabsTTSProvider
from app.ai.speech.language_mapper import (
    APP_TO_ELEVENLABS_LANGUAGE,
    PROVIDER_TO_APP_BCP47,
    map_bcp47_to_llm_language,
    normalize_detected_language,
    normalize_tts_language,
    resolve_provider_language_code,
    resolve_tts_language_for_model,
)
from app.ai.speech.pipeline import VoiceConversationPipeline, get_voice_pipeline
from app.ai.speech.service import (
    SpeechToTextService,
    SpeechUsageGuard,
    TextToSpeechService,
    TTSUsageGuard,
    build_speech_service,
    build_tts_service,
    get_speech_service,
    get_tts_service,
)
from app.ai.speech.text_normalizer import normalize_text_for_speech
from app.ai.speech.voice_registry import VoiceProfileRegistry

__all__ = [
    "APP_TO_ELEVENLABS_LANGUAGE",
    "BaseSTTProvider",
    "BaseTTSProvider",
    "ENABLED_AUDIO_FORMATS",
    "ElevenLabsSTTProvider",
    "ElevenLabsTTSProvider",
    "PROVIDER_TO_APP_BCP47",
    "STTResult",
    "STTWordTimestamp",
    "SpeechToTextService",
    "SpeechUsageGuard",
    "TTSSynthesisResult",
    "TTSUsageGuard",
    "TextToSpeechService",
    "ValidatedAudioFile",
    "ValidatedAudioOutput",
    "VoiceConversationPipeline",
    "VoiceProfileRegistry",
    "build_speech_service",
    "build_tts_service",
    "encode_audio_base64",
    "get_speech_service",
    "get_tts_service",
    "get_voice_pipeline",
    "map_bcp47_to_llm_language",
    "normalize_detected_language",
    "normalize_text_for_speech",
    "normalize_tts_language",
    "resolve_provider_language_code",
    "resolve_tts_language_for_model",
    "validate_audio_bytes",
    "validate_generated_audio",
]
