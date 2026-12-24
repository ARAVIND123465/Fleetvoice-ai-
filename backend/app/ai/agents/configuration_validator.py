"""Deterministic pre-publish validation for VoiceAgent configurations."""

from dataclasses import dataclass

from app.models.agent_language import AgentLanguage
from app.models.agent_tool import AgentTool
from app.models.agent_version import AgentVersion
from app.models.voice_configuration import VoiceConfiguration

SUPPORTED_LLM_MODELS: frozenset[str] = frozenset(
    {"gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"}
)
SUPPORTED_STT_MODELS: frozenset[str] = frozenset({"scribe_v3", "scribe_v3_live", "scribe_v1"})
SUPPORTED_TTS_MODELS: frozenset[str] = frozenset(
    {"eleven_v3", "eleven_multilingual_v2", "eleven_flash_v2_5"}
)
SUPPORTED_LANGUAGES: frozenset[str] = frozenset({"en-IN", "ta-IN", "hi-IN", "kn-IN"})

REGISTERED_TOOLS: frozenset[str] = frozenset(
    {
        "shipment_lookup",
        "driver_lookup",
        "vehicle_lookup",
        "shipment_status",
        "delivery_delay_report",
        "breakdown_report",
        "warehouse_status_lookup",
        "eta_calculation",
        "incident_create",
        "dispatcher_notify",
        "customer_notify",
        "human_escalation",
        "recovery_coordination",
    }
)

CONSEQUENTIAL_TOOLS_REQUIRING_APPROVAL: frozenset[str] = frozenset(
    {
        "incident_create",
        "dispatcher_notify",
        "customer_notify",
        "recovery_coordination",
    }
)


@dataclass(frozen=True)
class ValidationOutcome:
    valid: bool
    errors: list[str]
    warnings: list[str]


def validate_agent_version_for_publish(
    *,
    version: AgentVersion,
    voice_config: VoiceConfiguration | None,
    languages: list[AgentLanguage],
    tools: list[AgentTool],
) -> ValidationOutcome:
    """Validate completeness, provider models, languages, tool allowlist & approval rules."""
    errors: list[str] = []
    warnings: list[str] = []

    if len((version.system_prompt or "").strip()) < 10:
        errors.append("System prompt / instructions must be at least 10 characters.")
    if len((version.greeting_message or "").strip()) < 3:
        errors.append("Greeting message is required before publishing.")
    if version.llm_provider != "gemini":
        errors.append(f"Unsupported LLM provider '{version.llm_provider}'.")
    if version.llm_model not in SUPPORTED_LLM_MODELS:
        errors.append(f"Unsupported LLM model '{version.llm_model}'.")
    if not (30 <= version.maximum_call_duration_seconds <= 3600):
        errors.append("maximum_call_duration_seconds must be between 30 and 3600.")

    if voice_config is None:
        errors.append("Voice configuration is required before publishing.")
    else:
        if voice_config.stt_model not in SUPPORTED_STT_MODELS:
            errors.append(f"Unsupported STT model '{voice_config.stt_model}'.")
        if voice_config.tts_model not in SUPPORTED_TTS_MODELS:
            errors.append(f"Unsupported TTS model '{voice_config.tts_model}'.")
        if not voice_config.voice_id:
            warnings.append(
                "No voice_id configured; runtime will fall back to backend TTS_VOICE_ID."
            )

    enabled_langs = [lang for lang in languages if lang.is_enabled]
    defaults = [lang for lang in enabled_langs if lang.is_default]
    if not enabled_langs:
        errors.append("At least one enabled language is required.")
    if len(defaults) != 1:
        errors.append("Exactly one enabled default language is required.")
    for lang in enabled_langs:
        if lang.language_code not in SUPPORTED_LANGUAGES:
            errors.append(f"Unsupported language '{lang.language_code}'.")

    for tool in tools:
        if tool.tool_identifier not in REGISTERED_TOOLS:
            errors.append(f"Unregistered or unauthorized tool '{tool.tool_identifier}'.")
        if (
            tool.is_enabled
            and tool.tool_identifier in CONSEQUENTIAL_TOOLS_REQUIRING_APPROVAL
            and not tool.approval_required
        ):
            errors.append(
                f"Tool '{tool.tool_identifier}' is consequential and must require human approval."
            )

    return ValidationOutcome(valid=len(errors) == 0, errors=errors, warnings=warnings)
