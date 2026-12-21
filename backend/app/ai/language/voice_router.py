"""Language-aware ElevenLabs voice and TTS model routing with explicit fallback."""

from typing import Protocol

from app.ai.language.base import VoiceRouteDecision
from app.ai.language.language_mapper import (
    BCP47_TO_ISO639_1,
    get_tts_model_spec,
    resolve_tts_language_for_model,
)
from app.ai.language.language_registry import LanguageRegistry
from app.core.config import Settings
from app.core.exceptions import UnsupportedTTSLanguageError


class _VoiceProfileLike(Protocol):
    profile_id: str
    provider_voice_id: str


class VoiceRegistryProtocol(Protocol):
    """Structural contract decoupling VoiceRoutingService cleanly from speech package init."""

    def peek_profile(self, profile_id: str | None) -> _VoiceProfileLike: ...


class VoiceRoutingService:
    """Selects compatible TTS model, voice ID, and format without silent language switching."""

    def __init__(
        self,
        *,
        settings: Settings,
        language_registry: LanguageRegistry,
        voice_registry: VoiceRegistryProtocol,
    ) -> None:
        self._settings = settings
        self._langs = language_registry
        self._voices = voice_registry

    def route_for_language(
        self,
        *,
        language_bcp47: str,
        voice_profile: str | None = None,
        for_realtime: bool = False,
        allow_batch_model_fallback: bool | None = None,
    ) -> VoiceRouteDecision:
        """Determine verified TTS synthesis parameters or clean text-only limitation."""
        if allow_batch_model_fallback is None:
            allow_batch_model_fallback = for_realtime
        defn = self._langs.get(language_bcp47)
        if defn is None:
            return VoiceRouteDecision(
                language_bcp47=language_bcp47,
                model_id=self._settings.MULTILINGUAL_TTS_MODEL,
                voice_profile_id=voice_profile or "logistics_assistant",
                provider_voice_id="",
                tts_language_code=None,
                output_format=self._settings.TTS_OUTPUT_FORMAT,
                streaming_supported=False,
                batch_fallback_recommended=False,
                voice_available=False,
                limitation_note=f"Language '{language_bcp47}' is not enabled in LanguageRegistry.",
            )

        preferred_model = (
            self._settings.REALTIME_TTS_MODEL.strip()
            if for_realtime
            else self._settings.TTS_MODEL.strip()
        )
        multilingual_model = self._settings.MULTILINGUAL_TTS_MODEL.strip() or "eleven_v3"
        output_format = (
            self._settings.REALTIME_TTS_OUTPUT_FORMAT.strip()
            if for_realtime
            else self._settings.TTS_OUTPUT_FORMAT.strip()
        )

        # Resolve voice profile credentials safely without assuming hidden defaults
        profile_summary = self._voices.peek_profile(voice_profile)
        has_api_key = bool(self._settings.ELEVENLABS_API_KEY.strip())
        has_voice_id = bool(profile_summary.provider_voice_id.strip())

        pref_spec = get_tts_model_spec(preferred_model)
        if language_bcp47 in pref_spec.supported_bcp47:
            _, iso_lang = resolve_tts_language_for_model(language_bcp47, preferred_model)
            return VoiceRouteDecision(
                language_bcp47=language_bcp47,
                model_id=preferred_model,
                voice_profile_id=profile_summary.profile_id,
                provider_voice_id=profile_summary.provider_voice_id,
                tts_language_code=iso_lang,
                output_format=output_format,
                streaming_supported=for_realtime,
                batch_fallback_recommended=False,
                voice_available=has_api_key and has_voice_id,
                limitation_note=(
                    None
                    if (has_api_key and has_voice_id)
                    else "ElevenLabs API key or TTS voice ID is not configured; using text reply."
                ),
            )

        # Streaming model omits target language (e.g. eleven_flash_v2_5 omits Kannada kn-IN)
        multi_spec = get_tts_model_spec(multilingual_model)
        if allow_batch_model_fallback and language_bcp47 in multi_spec.supported_bcp47:
            iso_lang = (
                BCP47_TO_ISO639_1.get(language_bcp47)
                if multi_spec.accepts_language_code_param
                else None
            )
            return VoiceRouteDecision(
                language_bcp47=language_bcp47,
                model_id=multilingual_model,
                voice_profile_id=profile_summary.profile_id,
                provider_voice_id=profile_summary.provider_voice_id,
                tts_language_code=iso_lang,
                output_format=self._settings.TTS_OUTPUT_FORMAT if for_realtime else output_format,
                streaming_supported=False,
                batch_fallback_recommended=for_realtime,
                voice_available=has_api_key and has_voice_id,
                limitation_note=(
                    f"Streaming TTS model '{preferred_model}' does not support {language_bcp47}; "
                    f"falling back to batch synthesis with '{multilingual_model}'."
                ),
            )

        # Language unavailable on configured TTS model -> text reply with honest disclosure
        return VoiceRouteDecision(
            language_bcp47=language_bcp47,
            model_id=preferred_model,
            voice_profile_id=profile_summary.profile_id,
            provider_voice_id=profile_summary.provider_voice_id,
            tts_language_code=None,
            output_format=output_format,
            streaming_supported=False,
            batch_fallback_recommended=False,
            voice_available=False,
            limitation_note=(
                f"Speech synthesis unavailable for '{language_bcp47}' on model "
                f"'{preferred_model}'; returning validated text reply without switching language."
            ),
        )

    def ensure_or_raise_unsupported(self, language_bcp47: str) -> None:
        """Raise explicit UnsupportedTTSLanguageError when synthesis cannot proceed."""
        if not self._langs.is_supported(language_bcp47):
            raise UnsupportedTTSLanguageError(f"Language '{language_bcp47}' is not supported.")
