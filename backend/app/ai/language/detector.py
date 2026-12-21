"""Automatic language detection, explicit switch-command parser, and uncertainty guards."""

import re

from app.ai.language.base import DetectionConfidence, LanguageDetectionResult, LanguageSource
from app.ai.language.code_switching import analyze_code_switching
from app.ai.language.language_mapper import PROVIDER_TO_APP_BCP47
from app.ai.language.language_registry import LanguageRegistry

LOW_CONFIDENCE_PROBABILITY_THRESHOLD = 0.65

_SWITCH_COMMAND_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "en-IN",
        re.compile(
            r"(?:\b(?:please\s+)?(?:speak|talk|reply|respond|switch|continue)\s+"
            r"(?:to|in)\s+english\b|\benglish\s+only\b)",
            re.IGNORECASE,
        ),
    ),
    (
        "ta-IN",
        re.compile(
            r"(?:தமிழில்\s*(?:பேசுங்கள்|பேசு|பதில்\s*சொல்லுங்கள்)|"
            r"\b(?:please\s+)?(?:speak|talk|reply|respond|switch|continue)\s+"
            r"(?:to|in)\s+tamil\b|\btamil[-\s]*la\s+pesunga\b)",
            re.IGNORECASE,
        ),
    ),
    (
        "hi-IN",
        re.compile(
            r"(?:हिन्दी\s*में\s*(?:बात\s*कीजिए|बोलिए|बताइए)|"
            r"हिंदी\s*में\s*(?:बात\s*कीजिए|बोलिए|बताइए)|"
            r"\b(?:please\s+)?(?:speak|talk|reply|respond|switch|continue)\s+"
            r"(?:to|in)\s+hindi\b)",
            re.IGNORECASE,
        ),
    ),
    (
        "kn-IN",
        re.compile(
            r"(?:ಕನ್ನಡದಲ್ಲಿ\s*(?:ಮಾತನಾಡಿ|ಮಾತಾಡಿ|ಹೇಳಿ)|"
            r"\b(?:please\s+)?(?:speak|talk|reply|respond|switch|continue)\s+"
            r"(?:to|in)\s+kannada\b)",
            re.IGNORECASE,
        ),
    ),
)

_UNSUPPORTED_LANGUAGE_COMMAND_RE = re.compile(
    r"\b(?:please\s+)?(?:speak|talk|reply|respond|switch|continue)\s+(?:to|in)\s+"
    r"(french|spanish|german|japanese|korean|arabic|telugu|malayalam|marathi|bengali|"
    r"gujarati|punjabi|urdu|chinese|mandarin|italian|portuguese|russian)\b",
    re.IGNORECASE,
)


def parse_explicit_language_command(
    text: str,
    *,
    supported_codes: set[str],
) -> tuple[str | None, str | None]:
    """Detect explicit request to switch language without relying on probabilistic guesses.

    Returns ``(supported_bcp47, unsupported_name)``.
    """
    trimmed = text.strip()
    if not trimmed:
        return None, None

    for app_code, pattern in _SWITCH_COMMAND_PATTERNS:
        if pattern.search(trimmed):
            if app_code in supported_codes:
                return app_code, None
            return None, app_code

    unsupported = _UNSUPPORTED_LANGUAGE_COMMAND_RE.search(trimmed)
    if unsupported:
        return None, unsupported.group(1).capitalize()
    return None, None


class LanguageDetector:
    """Determines spoken/text language from provider metadata and deterministic script rules."""

    def __init__(self, registry: LanguageRegistry, *, auto_detection_enabled: bool = True) -> None:
        self._registry = registry
        self._auto_enabled = auto_detection_enabled

    def detect(
        self,
        *,
        text: str,
        provider_language_code: str | None = None,
        provider_probability: float | None = None,
        confirmed_preference: str | None = None,
        selection_mode: str = "auto",
        switch_confirmation_enabled: bool = True,
    ) -> LanguageDetectionResult:
        """Combine explicit commands, verified STT metadata, and code-switching safely.

        Never invents probability scores when ``provider_probability`` is omitted.
        """
        supported = {defn.app_code for defn in self._registry.list_languages()}
        fallback_lang = confirmed_preference or self._registry.default_language
        if fallback_lang not in supported:
            fallback_lang = self._registry.default_language

        explicit_target, unsupported_cmd = parse_explicit_language_command(
            text, supported_codes=supported
        )
        script_info = analyze_code_switching(text)

        if unsupported_cmd is not None:
            return LanguageDetectionResult(
                detected_language=None,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="uncertain",
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                switch_requested_language=None,
                unsupported_requested_language=unsupported_cmd,
                requires_confirmation=False,
                source="session_preference",
            )

        if explicit_target is not None:
            return LanguageDetectionResult(
                detected_language=explicit_target,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="high",
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                switch_requested_language=explicit_target,
                unsupported_requested_language=None,
                requires_confirmation=False,
                source="explicit_command",
            )

        # If manual language mode is pinned, do not flip unexpectedly based on STT auto guesses
        if selection_mode == "manual":
            normalized_provider = self._normalize_provider_code(provider_language_code, supported)
            return LanguageDetectionResult(
                detected_language=normalized_provider or script_info.dominant_language,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence=self._resolve_confidence(provider_probability, normalized_provider),
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                switch_requested_language=None,
                unsupported_requested_language=None,
                requires_confirmation=False,
                source="manual_selection",
            )

        normalized_provider = self._normalize_provider_code(provider_language_code, supported)

        # If ElevenLabs returned an explicit language NOT supported by FleetVoice AI (e.g. 'fra')
        if (
            provider_language_code
            and provider_language_code.strip()
            and normalized_provider is None
        ):
            if script_info.dominant_language and script_info.dominant_language in supported:
                return LanguageDetectionResult(
                    detected_language=script_info.dominant_language,
                    raw_provider_code=provider_language_code,
                    provider_probability=provider_probability,
                    confidence="medium",
                    mixed_language_detected=script_info.mixed_language_detected,
                    secondary_languages=script_info.secondary_languages,
                    requires_confirmation=False,
                    source="text_script_hint",
                )
            return LanguageDetectionResult(
                detected_language=None,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="uncertain",
                mixed_language_detected=False,
                unsupported_requested_language=provider_language_code.strip(),
                requires_confirmation=switch_confirmation_enabled,
                source="session_preference",
            )

        # Low-probability STT metadata: avoid unexpected switch; preserve preference
        if (
            provider_probability is not None
            and provider_probability < LOW_CONFIDENCE_PROBABILITY_THRESHOLD
        ):
            return LanguageDetectionResult(
                detected_language=normalized_provider or script_info.dominant_language,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="low",
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                requires_confirmation=bool(
                    switch_confirmation_enabled
                    and (normalized_provider or script_info.dominant_language)
                    and (normalized_provider or script_info.dominant_language) != fallback_lang
                ),
                source="session_preference",
            )

        # Regional Indic code-switching wins if Scribe tagged 'eng' over Tamil/Hindi/Kannada script
        if (
            script_info.dominant_language in ("ta-IN", "hi-IN", "kn-IN")
            and script_info.dominant_language in supported
        ):
            source: LanguageSource = (
                "stt_detected"
                if normalized_provider == script_info.dominant_language
                else "text_script_hint"
            )
            return LanguageDetectionResult(
                detected_language=script_info.dominant_language,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="high" if normalized_provider else "medium",
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                requires_confirmation=False,
                source=source,
            )

        # Guard single borrowed logistics loanwords when previous confirmed language is non-English
        token_count = len(text.strip().split())
        if (
            normalized_provider == "en-IN"
            and fallback_lang != "en-IN"
            and token_count <= 2
            and len(script_info.non_loanword_latin_tokens) == 0
        ):
            return LanguageDetectionResult(
                detected_language=fallback_lang,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="medium",
                mixed_language_detected=True,
                secondary_languages=("en-IN",),
                requires_confirmation=False,
                source="session_preference",
            )

        if normalized_provider is not None and self._auto_enabled:
            return LanguageDetectionResult(
                detected_language=normalized_provider,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence=self._resolve_confidence(provider_probability, normalized_provider),
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                requires_confirmation=False,
                source="stt_detected",
            )

        if script_info.dominant_language and script_info.dominant_language in supported:
            return LanguageDetectionResult(
                detected_language=script_info.dominant_language,
                raw_provider_code=provider_language_code,
                provider_probability=provider_probability,
                confidence="medium",
                mixed_language_detected=script_info.mixed_language_detected,
                secondary_languages=script_info.secondary_languages,
                requires_confirmation=False,
                source="text_script_hint",
            )

        return LanguageDetectionResult(
            detected_language=fallback_lang,
            raw_provider_code=provider_language_code,
            provider_probability=provider_probability,
            confidence="uncertain",
            mixed_language_detected=False,
            requires_confirmation=switch_confirmation_enabled,
            source="default_fallback",
        )

    @staticmethod
    def _normalize_provider_code(raw: str | None, supported: set[str]) -> str | None:
        if not raw:
            return None
        mapped = PROVIDER_TO_APP_BCP47.get(raw.strip().lower())
        if mapped and mapped in supported:
            return mapped
        return None

    @staticmethod
    def _resolve_confidence(prob: float | None, detected: str | None) -> DetectionConfidence:
        if detected is None:
            return "uncertain"
        if prob is None:
            return "medium"
        if prob >= 0.85:
            return "high"
        if prob >= LOW_CONFIDENCE_PROBABILITY_THRESHOLD:
            return "medium"
        return "low"
