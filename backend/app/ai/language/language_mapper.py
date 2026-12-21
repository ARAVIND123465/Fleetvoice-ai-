"""Normalized mapping utilities between application locales and ElevenLabs/Gemini codes."""

from dataclasses import dataclass

from app.ai.language.base import LanguageDefinition
from app.core.exceptions import UnsupportedLanguageError, UnsupportedTTSLanguageError
from app.schemas.chat import SupportedLanguage

APPLICATION_LOCALE_CODES: tuple[str, ...] = ("en-IN", "ta-IN", "hi-IN", "kn-IN")

APP_TO_ELEVENLABS_LANGUAGE: dict[str, str] = {
    "en-in": "eng",
    "english": "eng",
    "en": "eng",
    "eng": "eng",
    "ta-in": "tam",
    "tamil": "tam",
    "ta": "tam",
    "tam": "tam",
    "hi-in": "hin",
    "hindi": "hin",
    "hi": "hin",
    "hin": "hin",
    "kn-in": "kan",
    "kannada": "kan",
    "kn": "kan",
    "kan": "kan",
}

PROVIDER_TO_APP_BCP47: dict[str, str] = {
    "eng": "en-IN",
    "en": "en-IN",
    "en-in": "en-IN",
    "tam": "ta-IN",
    "ta": "ta-IN",
    "ta-in": "ta-IN",
    "hin": "hi-IN",
    "hi": "hi-IN",
    "hi-in": "hi-IN",
    "kan": "kn-IN",
    "kn": "kn-IN",
    "kn-in": "kn-IN",
}

BCP47_TO_GEMINI_LANGUAGE: dict[str, SupportedLanguage] = {
    "en-IN": "English",
    "ta-IN": "Tamil",
    "hi-IN": "Hindi",
    "kn-IN": "Kannada",
}

APP_TO_TTS_BCP47: dict[str, str] = {
    "en-in": "en-IN",
    "english": "en-IN",
    "en": "en-IN",
    "eng": "en-IN",
    "ta-in": "ta-IN",
    "tamil": "ta-IN",
    "ta": "ta-IN",
    "tam": "ta-IN",
    "hi-in": "hi-IN",
    "hindi": "hi-IN",
    "hi": "hi-IN",
    "hin": "hi-IN",
    "kn-in": "kn-IN",
    "kannada": "kn-IN",
    "kn": "kn-IN",
    "kan": "kn-IN",
}

BCP47_TO_ISO639_1: dict[str, str] = {
    "en-IN": "en",
    "ta-IN": "ta",
    "hi-IN": "hi",
    "kn-IN": "kn",
}


@dataclass(frozen=True)
class TTSModelSpec:
    """Verified language, API parameter, and billing profile per ElevenLabs TTS model."""

    model_id: str
    supported_bcp47: tuple[str, ...]
    accepts_language_code_param: bool
    credits_per_char: float
    use_v3_stability_mode: bool


# Capability table derived from official ElevenLabs model documentation
TTS_MODEL_SPECS: dict[str, TTSModelSpec] = {
    "eleven_v3": TTSModelSpec(
        model_id="eleven_v3",
        supported_bcp47=("en-IN", "ta-IN", "hi-IN", "kn-IN"),
        accepts_language_code_param=True,
        credits_per_char=1.0,
        use_v3_stability_mode=True,
    ),
    "eleven_flash_v2_5": TTSModelSpec(
        model_id="eleven_flash_v2_5",
        supported_bcp47=("en-IN", "ta-IN", "hi-IN"),
        accepts_language_code_param=True,
        credits_per_char=0.5,
        use_v3_stability_mode=False,
    ),
    "eleven_turbo_v2_5": TTSModelSpec(
        model_id="eleven_turbo_v2_5",
        supported_bcp47=("en-IN", "ta-IN", "hi-IN"),
        accepts_language_code_param=True,
        credits_per_char=0.5,
        use_v3_stability_mode=False,
    ),
    "eleven_multilingual_v2": TTSModelSpec(
        model_id="eleven_multilingual_v2",
        supported_bcp47=("en-IN", "ta-IN", "hi-IN"),
        accepts_language_code_param=False,
        credits_per_char=1.0,
        use_v3_stability_mode=False,
    ),
    "eleven_monolingual_v1": TTSModelSpec(
        model_id="eleven_monolingual_v1",
        supported_bcp47=("en-IN",),
        accepts_language_code_param=False,
        credits_per_char=1.0,
        use_v3_stability_mode=False,
    ),
    "eleven_english_sts_v2": TTSModelSpec(
        model_id="eleven_english_sts_v2",
        supported_bcp47=("en-IN",),
        accepts_language_code_param=False,
        credits_per_char=1.0,
        use_v3_stability_mode=False,
    ),
}


def resolve_provider_language_code(requested_language: str | None) -> str | None:
    """Map application language hint to ElevenLabs ISO-639-3 code, or None for auto-detect."""
    if requested_language is None:
        return None
    cleaned = requested_language.strip()
    if not cleaned or cleaned.lower() == "auto":
        return None

    mapped = APP_TO_ELEVENLABS_LANGUAGE.get(cleaned.lower())
    if mapped is None:
        raise UnsupportedLanguageError(cleaned)
    return mapped


def normalize_to_app_bcp47(language_input: str | None, *, allow_auto: bool = False) -> str | None:
    """Resolve locale strings to canonical en-IN/ta-IN/hi-IN/kn-IN (or None if auto)."""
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


def normalize_detected_language(
    provider_code: str | None,
    *,
    requested_language: str | None = None,
) -> str:
    """Normalize provider language code to canonical BCP-47 tag without silent substitution."""
    if provider_code:
        cleaned = provider_code.strip()
        canonical = PROVIDER_TO_APP_BCP47.get(cleaned.lower())
        if canonical is not None:
            return canonical
        return cleaned

    if requested_language and requested_language.strip().lower() != "auto":
        provider_iso = resolve_provider_language_code(requested_language)
        if provider_iso and provider_iso in PROVIDER_TO_APP_BCP47:
            return PROVIDER_TO_APP_BCP47[provider_iso]

    return "unknown"


def map_bcp47_to_llm_language(bcp47_or_code: str) -> SupportedLanguage:
    """Convert verified BCP-47 tag into Gemini SupportedLanguage or fail safely."""
    canonical = PROVIDER_TO_APP_BCP47.get(bcp47_or_code.lower(), bcp47_or_code)
    llm_lang = BCP47_TO_GEMINI_LANGUAGE.get(canonical)
    if llm_lang is None:
        raise UnsupportedLanguageError(bcp47_or_code)
    return llm_lang


def get_tts_model_spec(model_id: str) -> TTSModelSpec:
    """Return capability metadata for known ElevenLabs models or safe extensible fallback."""
    cleaned = model_id.strip()
    if cleaned in TTS_MODEL_SPECS:
        return TTS_MODEL_SPECS[cleaned]
    return TTSModelSpec(
        model_id=cleaned,
        supported_bcp47=("en-IN", "ta-IN", "hi-IN", "kn-IN"),
        accepts_language_code_param=True,
        credits_per_char=1.0,
        use_v3_stability_mode=cleaned.startswith("eleven_v3"),
    )


def normalize_tts_language(requested_language: str | None) -> str:
    """Validate and normalize requested TTS language to canonical BCP-47 tag."""
    if requested_language is None or not requested_language.strip():
        raise UnsupportedTTSLanguageError("Language must be one of en-IN, ta-IN, hi-IN, or kn-IN.")
    cleaned = requested_language.strip()
    canonical = APP_TO_TTS_BCP47.get(cleaned.lower())
    if canonical is None:
        raise UnsupportedTTSLanguageError(
            f"Language '{cleaned}' is unsupported for TTS. Supported: en-IN, ta-IN, hi-IN, kn-IN."
        )
    return canonical


def resolve_tts_language_for_model(
    requested_language: str, model_id: str
) -> tuple[str, str | None]:
    """Verify TTS language is supported by the active model and return (bcp47, iso_639_1)."""
    canonical = normalize_tts_language(requested_language)
    spec = get_tts_model_spec(model_id)
    if canonical not in spec.supported_bcp47:
        raise UnsupportedTTSLanguageError(
            f"TTS model '{spec.model_id}' does not support language '{canonical}'. "
            f"Supported by this model: {', '.join(spec.supported_bcp47)}."
        )
    iso_code = BCP47_TO_ISO639_1[canonical] if spec.accepts_language_code_param else None
    return canonical, iso_code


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
