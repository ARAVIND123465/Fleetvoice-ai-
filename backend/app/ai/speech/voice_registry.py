"""Configurable application voice profile registry with bounded TTL account verification."""

import logging
import threading
import time
from dataclasses import dataclass

from app.ai.speech.base import BaseTTSProvider
from app.ai.speech.language_mapper import get_tts_model_spec
from app.core.config import Settings
from app.core.exceptions import (
    TTSConfigurationError,
    TTSVoiceNotFoundError,
    TTSVoiceUnavailableError,
    UnsupportedTTSLanguageError,
)

logger = logging.getLogger("fleetvoice.api.speech.voices")

DEFAULT_VOICE_PROFILE_ID = "logistics_assistant"


@dataclass(frozen=True)
class VoiceProfileConfig:
    """Internal configured application voice persona mapped to an account provider voice ID."""

    profile_id: str
    display_name: str
    description: str
    provider_voice_id: str
    supported_languages: tuple[str, ...]
    compatible_models: tuple[str, ...]


@dataclass(frozen=True)
class ResolvedVoiceProfile:
    """Public-safe or verified execution profile resolved for synthesis or listing."""

    profile_id: str
    display_name: str
    description: str
    provider_voice_id: str
    supported_languages: list[str]
    availability: str


class VoiceProfileRegistry:
    """Holds curated FleetVoice personas and TTL-cached account voice availability checks."""

    def __init__(
        self,
        *,
        settings: Settings,
        ttl_seconds: int = 300,
    ) -> None:
        self._settings = settings
        self._ttl_seconds = ttl_seconds
        self._lock = threading.Lock()
        self._cached_account_voice_ids: set[str] | None = None
        self._cache_expires_at: float = 0.0

        default_voice = settings.TTS_VOICE_ID.strip()
        model_spec = get_tts_model_spec(settings.TTS_MODEL)
        model_langs = model_spec.supported_bcp47
        known_models = (
            settings.TTS_MODEL.strip(),
            "eleven_v3",
            "eleven_flash_v2_5",
            "eleven_multilingual_v2",
        )
        dedup_models = tuple(dict.fromkeys(m for m in known_models if m))

        self._profiles: dict[str, VoiceProfileConfig] = {
            "logistics_assistant": VoiceProfileConfig(
                profile_id="logistics_assistant",
                display_name="Professional Logistics Assistant",
                description="Calm, clear voice optimized for dispatch coordination and ETA calls.",
                provider_voice_id=settings.TTS_VOICE_LOGISTICS_ID.strip() or default_voice,
                supported_languages=model_langs,
                compatible_models=dedup_models,
            ),
            "driver_assistance": VoiceProfileConfig(
                profile_id="driver_assistance",
                display_name="Friendly Driver Assistance Assistant",
                description="Warm, supportive voice tailored for driver check-ins and breakdowns.",
                provider_voice_id=settings.TTS_VOICE_DRIVER_ID.strip() or default_voice,
                supported_languages=model_langs,
                compatible_models=dedup_models,
            ),
            "fleet_operations": VoiceProfileConfig(
                profile_id="fleet_operations",
                display_name="Fleet Operations Assistant",
                description=(
                    "Structured, concise voice suited for depot dock and incident escalations."
                ),
                provider_voice_id=settings.TTS_VOICE_FLEET_OPS_ID.strip() or default_voice,
                supported_languages=model_langs,
                compatible_models=dedup_models,
            ),
            "customer_support": VoiceProfileConfig(
                profile_id="customer_support",
                display_name="Customer Shipment Support Assistant",
                description=(
                    "Courteous delivery communication voice for shipment ETA notifications."
                ),
                provider_voice_id=settings.TTS_VOICE_CUSTOMER_ID.strip() or default_voice,
                supported_languages=model_langs,
                compatible_models=dedup_models,
            ),
        }

    def _get_cached_voice_ids(self) -> set[str] | None:
        with self._lock:
            if (
                self._cached_account_voice_ids is not None
                and time.monotonic() < self._cache_expires_at
            ):
                return set(self._cached_account_voice_ids)
            return None

    def set_cached_voice_ids(self, voice_ids: set[str]) -> None:
        """Populate cached account voice IDs cleanly (also used in isolated tests)."""
        with self._lock:
            self._cached_account_voice_ids = set(voice_ids)
            self._cache_expires_at = time.monotonic() + self._ttl_seconds

    async def refresh_availability_if_needed(
        self,
        tts_provider: BaseTTSProvider,
        *,
        force: bool = False,
    ) -> set[str] | None:
        """Refresh account voice inventory strictly when cache expires and key exists."""
        if not self._settings.ELEVENLABS_API_KEY.strip():
            return None

        if not force:
            cached = self._get_cached_voice_ids()
            if cached is not None:
                return cached

        voice_ids = await tts_provider.fetch_account_voice_ids()
        if voice_ids is not None:
            self.set_cached_voice_ids(voice_ids)
        return voice_ids

    def _compute_availability(self, profile: VoiceProfileConfig) -> str:
        api_key_set = bool(self._settings.ELEVENLABS_API_KEY.strip())
        if not api_key_set:
            return "not_configured"
        if not profile.provider_voice_id:
            return "voice_not_configured"

        cached_ids = self._get_cached_voice_ids()
        if cached_ids is None:
            return "available_unverified"
        if profile.provider_voice_id in cached_ids:
            return "available"
        return "unavailable"

    def list_profiles(self) -> list[ResolvedVoiceProfile]:
        """Return public-safe voice profiles without exposing private ElevenLabs voice IDs."""
        return [
            ResolvedVoiceProfile(
                profile_id=p.profile_id,
                display_name=p.display_name,
                description=p.description,
                provider_voice_id=p.provider_voice_id,
                supported_languages=list(p.supported_languages),
                availability=self._compute_availability(p),
            )
            for p in self._profiles.values()
        ]

    def peek_profile(self, profile_id: str | None) -> VoiceProfileConfig:
        """Inspect voice profile configuration cleanly without mutating or failing on missing key."""
        selected_id = (profile_id or DEFAULT_VOICE_PROFILE_ID).strip()
        profile = self._profiles.get(selected_id)
        if profile is None:
            raise TTSVoiceNotFoundError(selected_id)
        return profile

    def resolve_for_synthesis(
        self,
        *,
        profile_id: str | None,
        language_bcp47: str,
        model_id: str | None = None,
    ) -> ResolvedVoiceProfile:
        """Resolve and validate selected profile readiness, model compatibility & account access."""
        selected_id = (profile_id or DEFAULT_VOICE_PROFILE_ID).strip()
        profile = self._profiles.get(selected_id)
        if profile is None:
            raise TTSVoiceNotFoundError(selected_id)

        if not self._settings.ELEVENLABS_API_KEY.strip():
            raise TTSConfigurationError("ELEVENLABS_API_KEY is not configured.")

        if not profile.provider_voice_id:
            raise TTSConfigurationError(
                f"TTS_VOICE_ID is not configured for voice profile '{selected_id}'."
            )

        active_model = (model_id or self._settings.TTS_MODEL).strip()
        allowed_langs = (
            get_tts_model_spec(active_model).supported_bcp47
            if model_id is not None
            else profile.supported_languages
        )
        if language_bcp47 not in allowed_langs:
            raise UnsupportedTTSLanguageError(
                f"Voice profile '{selected_id}' with model '{active_model}' does not "
                f"support language '{language_bcp47}'."
            )

        availability = self._compute_availability(profile)
        if availability == "unavailable":
            raise TTSVoiceUnavailableError(
                f"Configured voice for '{selected_id}' is not enabled on this ElevenLabs account."
            )

        return ResolvedVoiceProfile(
            profile_id=profile.profile_id,
            display_name=profile.display_name,
            description=profile.description,
            provider_voice_id=profile.provider_voice_id,
            supported_languages=list(profile.supported_languages),
            availability=availability,
        )
