"""Backward-compatible re-export delegating to app.ai.language.language_mapper."""

from app.ai.language.language_mapper import (
    APP_TO_ELEVENLABS_LANGUAGE,
    APP_TO_TTS_BCP47,
    BCP47_TO_GEMINI_LANGUAGE,
    BCP47_TO_ISO639_1,
    PROVIDER_TO_APP_BCP47,
    TTS_MODEL_SPECS,
    TTSModelSpec,
    get_tts_model_spec,
    map_bcp47_to_llm_language,
    normalize_detected_language,
    normalize_to_app_bcp47,
    normalize_tts_language,
    resolve_provider_language_code,
    resolve_tts_language_for_model,
)

__all__ = [
    "APP_TO_ELEVENLABS_LANGUAGE",
    "APP_TO_TTS_BCP47",
    "BCP47_TO_GEMINI_LANGUAGE",
    "BCP47_TO_ISO639_1",
    "PROVIDER_TO_APP_BCP47",
    "TTSModelSpec",
    "TTS_MODEL_SPECS",
    "get_tts_model_spec",
    "map_bcp47_to_llm_language",
    "normalize_detected_language",
    "normalize_to_app_bcp47",
    "normalize_tts_language",
    "resolve_provider_language_code",
    "resolve_tts_language_for_model",
]
