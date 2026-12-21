"""Centralized language registry separating application locales from vendor language codes."""

from dataclasses import dataclass

from app.ai.language.base import LanguageAvailabilityStatus, LanguageDefinition
from app.ai.language.language_mapper import TTS_MODEL_SPECS
from app.core.config import Settings

STT_MODEL_LANGUAGES: dict[str, tuple[str, ...]] = {
    "scribe_v3": ("en-IN", "ta-IN", "hi-IN", "kn-IN"),
    "scribe_v2": ("en-IN", "ta-IN", "hi-IN", "kn-IN"),
    "scribe_v3_live": ("en-IN", "ta-IN", "hi-IN", "kn-IN"),
    "scribe_v2_realtime": ("en-IN", "ta-IN", "hi-IN", "kn-IN"),
}


@dataclass(frozen=True)
class _StaticLanguageSpec:
    app_code: str
    display_name: str
    native_name: str
    llm_name: str
    stt_code: str
    realtime_stt_code: str
    tts_code: str
    unicode_script: str


_BASE_SPECS: dict[str, _StaticLanguageSpec] = {
    "en-IN": _StaticLanguageSpec(
        app_code="en-IN",
        display_name="English",
        native_name="English",
        llm_name="English",
        stt_code="eng",
        realtime_stt_code="en",
        tts_code="en",
        unicode_script="Latin",
    ),
    "ta-IN": _StaticLanguageSpec(
        app_code="ta-IN",
        display_name="Tamil",
        native_name="தமிழ்",
        llm_name="Tamil",
        stt_code="tam",
        realtime_stt_code="ta",
        tts_code="ta",
        unicode_script="Tamil",
    ),
    "hi-IN": _StaticLanguageSpec(
        app_code="hi-IN",
        display_name="Hindi",
        native_name="हिन्दी",
        llm_name="Hindi",
        stt_code="hin",
        realtime_stt_code="hi",
        tts_code="hi",
        unicode_script="Devanagari",
    ),
    "kn-IN": _StaticLanguageSpec(
        app_code="kn-IN",
        display_name="Kannada",
        native_name="ಕನ್ನಡ",
        llm_name="Kannada",
        stt_code="kan",
        realtime_stt_code="kn",
        tts_code="kn",
        unicode_script="Kannada",
    ),
}


class LanguageRegistry:
    """Provides verified per-language capabilities across STT, Gemini LLM, and ElevenLabs TTS."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._definitions: dict[str, LanguageDefinition] = {}

        configured_codes = [c for c in settings.SUPPORTED_LANGUAGES if c in _BASE_SPECS]
        if not configured_codes:
            configured_codes = ["en-IN", "ta-IN", "hi-IN", "kn-IN"]

        for code in configured_codes:
            spec = _BASE_SPECS[code]
            stt_models = tuple(
                model_id
                for model_id, langs in STT_MODEL_LANGUAGES.items()
                if spec.app_code in langs
            )
            tts_models = tuple(
                model_id
                for model_id, model_spec in TTS_MODEL_SPECS.items()
                if spec.app_code in model_spec.supported_bcp47
            )
            self._definitions[code] = LanguageDefinition(
                app_code=spec.app_code,
                display_name=spec.display_name,
                native_name=spec.native_name,
                llm_name=spec.llm_name,
                stt_code=spec.stt_code,
                realtime_stt_code=spec.realtime_stt_code,
                tts_code=spec.tts_code,
                supported_stt_models=stt_models,
                supported_tts_models=tts_models,
                voice_profiles=(
                    "logistics_assistant",
                    "driver_assistance",
                    "fleet_operations",
                    "customer_support",
                ),
                availability_status=self._resolve_availability(spec.app_code, tts_models),
                fallback_behavior=self._resolve_fallback_behavior(spec.app_code, tts_models),
                unicode_script=spec.unicode_script,
            )

    def _has_voice_configured(self) -> bool:
        return any(
            bool(v.strip())
            for v in (
                self._settings.TTS_VOICE_ID,
                self._settings.TTS_VOICE_LOGISTICS_ID,
                self._settings.TTS_VOICE_DRIVER_ID,
                self._settings.TTS_VOICE_FLEET_OPS_ID,
                self._settings.TTS_VOICE_CUSTOMER_ID,
            )
        )

    def _resolve_availability(
        self, app_code: str, tts_models: tuple[str, ...]
    ) -> LanguageAvailabilityStatus:
        llm_ok = bool(self._settings.GEMINI_API_KEY.strip())
        eleven_ok = bool(self._settings.ELEVENLABS_API_KEY.strip())
        voice_ok = self._has_voice_configured()

        if not llm_ok:
            return "not_configured"
        if not eleven_ok or not voice_ok:
            return "text_only"

        active_tts = (
            self._settings.MULTILINGUAL_TTS_MODEL.strip() or self._settings.TTS_MODEL.strip()
        )
        if (
            active_tts in TTS_MODEL_SPECS
            and app_code not in TTS_MODEL_SPECS[active_tts].supported_bcp47
            and not tts_models
        ):
            return "text_only"
        return "ready_unverified"

    def _resolve_fallback_behavior(self, app_code: str, tts_models: tuple[str, ...]) -> str:
        active_tts = self._settings.TTS_MODEL.strip()
        rt_tts = self._settings.REALTIME_TTS_MODEL.strip()
        multi_tts = self._settings.MULTILINGUAL_TTS_MODEL.strip()

        if (
            app_code
            not in TTS_MODEL_SPECS.get(rt_tts, TTS_MODEL_SPECS["eleven_v3"]).supported_bcp47
        ):
            return (
                f"Streaming model '{rt_tts}' omits {app_code}; route via '{multi_tts}' "
                "or fall back to text-only reply."
            )
        if not self._settings.ELEVENLABS_API_KEY.strip() or not self._has_voice_configured():
            return "Voice credentials/profile unconfigured; return validated Gemini text reply."
        if active_tts not in tts_models and tts_models:
            return f"Route TTS via '{tts_models[0]}' or degrade to text-only response."
        return "Respond and synthesize speech in confirmed language; never switch silently."

    @property
    def default_language(self) -> str:
        """Return validated default application BCP-47 locale."""
        candidate = self._settings.DEFAULT_LANGUAGE.strip()
        if candidate in self._definitions:
            return candidate
        return next(iter(self._definitions))

    def list_languages(self) -> list[LanguageDefinition]:
        """Return all configured application languages in declaration order."""
        return list(self._definitions.values())

    def get(self, app_code: str) -> LanguageDefinition | None:
        """Look up canonical language definition by BCP-47 locale."""
        return self._definitions.get(app_code)

    def is_supported(self, app_code: str) -> bool:
        """Return True if BCP-47 locale is enabled in current configuration."""
        return app_code in self._definitions

    def supports_stt_multilang_mode(self, model_id: str | None = None) -> bool:
        """Verify documented Scribe v3 Live multilang_mode gating strictly."""
        resolved = (model_id or self._settings.REALTIME_STT_MODEL).strip()
        return resolved == "scribe_v3_live" and bool(self._settings.REALTIME_MULTILINGUAL_MODE)
