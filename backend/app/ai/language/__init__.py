"""FleetVoice AI multilingual voice intelligence, detection, glossary & routing exports."""

from app.ai.language.base import (
    DetectionConfidence,
    LanguageAvailabilityStatus,
    LanguageChangeRecord,
    LanguageContextState,
    LanguageDefinition,
    LanguageDetectionResult,
    LanguageMode,
    LanguageSource,
    StructuredMultilingualDecision,
    VoiceRouteDecision,
)
from app.ai.language.code_switching import (
    CodeSwitchAnalysis,
    analyze_code_switching,
    resolve_stt_code_switch_params,
)
from app.ai.language.context_manager import (
    ConversationLanguageContextManager,
    ResolvedTurnLanguageDecision,
)
from app.ai.language.detector import LanguageDetector, parse_explicit_language_command
from app.ai.language.language_registry import LanguageRegistry
from app.ai.language.logistics_glossary import (
    DEFAULT_LOGISTICS_GLOSSARY,
    INDIAN_LOGISTICS_CITIES,
    build_glossary_prompt_hint,
    detect_known_cities,
    extract_logistics_identifiers,
    find_uncertain_identifiers,
)
from app.ai.language.response_validator import (
    sanitize_spoken_reply_text,
    verify_identifiers_preserved,
)
from app.ai.language.voice_router import VoiceRoutingService

__all__ = [
    "CodeSwitchAnalysis",
    "ConversationLanguageContextManager",
    "DEFAULT_LOGISTICS_GLOSSARY",
    "DetectionConfidence",
    "INDIAN_LOGISTICS_CITIES",
    "LanguageAvailabilityStatus",
    "LanguageChangeRecord",
    "LanguageContextState",
    "LanguageDefinition",
    "LanguageDetectionResult",
    "LanguageDetector",
    "LanguageMode",
    "LanguageRegistry",
    "LanguageSource",
    "ResolvedTurnLanguageDecision",
    "StructuredMultilingualDecision",
    "VoiceRouteDecision",
    "VoiceRoutingService",
    "analyze_code_switching",
    "build_glossary_prompt_hint",
    "detect_known_cities",
    "extract_logistics_identifiers",
    "find_uncertain_identifiers",
    "parse_explicit_language_command",
    "resolve_stt_code_switch_params",
    "sanitize_spoken_reply_text",
    "verify_identifiers_preserved",
]
