"""Normalized mapping utilities between application locales and ElevenLabs/Gemini codes."""

from app.ai.language.base import LanguageDefinition
from app.ai.speech.language_mapper import (
    APP_TO_ELEVENLABS_LANGUAGE,
    APP_TO_TTS_BCP47,
    BCP47_TO_GEMINI_LANGUAGE,
    BCP47_TO_ISO639_1,
    PROVIDER_TO_APP_BCP47,
    get_tts_model_spec,
    map_bcp47_to_llm_language,
    normalize_detected_language,
    normalize_tts_language,
    resolve_provider_language_code,
    resolve_tts_language_for_model,
)
from app.core.exceptions import UnsupportedLanguageError
from app.schemas.chat import SupportedLanguage

APPLICATION_LOCALE_CODES: tuple[str, ...] = ("en-IN", "ta-IN", "hi-IN", "kn-IN")


def normalize_to_app_bcp47(language_input: str | None, *, allow_auto: bool = False) -> str | None:
    """Resolve user/provider locale strings to canonical en-IN/ta-IN/hi-IN/kn-IN (or None if auto)."""
    if language_input is None:
        return None if allow_auto else "en-IN"
    cleaned = language_input.strip()
    if not cleaned or cleaned.lower() == "auto":
        if allow_auto:
            return None
        raise UnsupportedLanguageError("auto")

    mapped = APP_TO_TTS_BCP47.get(cleaned.lower()) or PROVIDER_TO_APP_BCP47.get(cleaned.lower())
    if mapped is None:
        raise UnsupportedLanguageError(cleaned)
    return mapped


def to_stt_iso639_3(app_code_or_auto: str | None) -> str | None:
    """Convert application locale cleanly to batch Scribe ISO-639-3 code (eng/tam/hin/kan)."""
    return resolve_provider_language_code(app_code_or_auto)


def to_realtime_stt_iso639_1(app_code_or_auto: str | None) -> str | None:
    """Convert application locale cleanly to realtime Scribe ISO-639-1 code (en/ta/hi/kn)."""
    bcp47 = normalize_to_app_bcp47(app_code_or_auto, allow_auto=True)
    if bcp47 is None:
        return None
    return BCP47_TO_ISO639_1[bcp47]


def to_gemini_language_name(app_code: str) -> SupportedLanguage:
    """Map canonical application BCP-47 tag strictly to Gemini SupportedLanguage name."""
    return map_bcp47_to_llm_language(app_code)


def format_provider_codes_for_language(defn: LanguageDefinition) -> dict[str, str]:
    """Return explicit separation between app locale and vendor codes for inspection/API output."""
    return {
        "application_code": defn.app_code,
        "stt_code": defn.stt_code,
        "realtime_stt_code": defn.realtime_stt_code,
        "tts_code": defn.tts_code,
    }


__all__ = [
    "APPLICATION_LOCALE_CODES",
    "APP_TO_ELEVENLABS_LANGUAGE",
    "APP_TO_TTS_BCP47",
    "BCP47_TO_GEMINI_LANGUAGE",
    "BCP47_TO_ISO639_1",
    "PROVIDER_TO_APP_BCP47",
    "format_provider_codes_for_language",
    "get_tts_model_spec",
    "map_bcp47_to_llm_language",
    "normalize_detected_language",
    "normalize_to_app_bcp47",
    "normalize_tts_language",
    "resolve_provider_language_code",
    "resolve_tts_language_for_model",
    "to_gemini_language_name",
    "to_realtime_stt_iso639_1",
    "to_stt_iso639_3",
]
