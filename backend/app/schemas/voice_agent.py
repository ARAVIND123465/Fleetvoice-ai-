"""Pydantic V2 schemas for Voice Agents, Versions, Configuration & Templates."""

import re
import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.agent_version import AgentVersionStatus
from app.models.voice_agent import AgentCategory, AgentStatus

AGENT_TONES = Literal["PROFESSIONAL", "FRIENDLY", "FORMAL", "CALM", "CONCISE", "EMPATHETIC"]
LANG_CODE = Literal["en-IN", "ta-IN", "hi-IN", "kn-IN"]
AGENT_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def normalize_agent_slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")


class VoiceConfigPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stt_provider: Literal["elevenlabs"] = "elevenlabs"
    stt_model: str = Field(default="scribe_v3", max_length=60)
    tts_provider: Literal["elevenlabs"] = "elevenlabs"
    tts_model: str = Field(default="eleven_v3", max_length=60)
    voice_id: str | None = Field(default=None, max_length=120)
    voice_display_name: str | None = Field(default=None, max_length=120)
    speaking_speed: float = Field(default=1.0, ge=0.5, le=2.0)
    stability: float = Field(default=0.5, ge=0.0, le=1.0)
    similarity_boost: float = Field(default=0.75, ge=0.0, le=1.0)
    style: float = Field(default=0.0, ge=0.0, le=1.0)
    output_audio_format: str = Field(default="mp3_44100_128", max_length=40)
    interruption_enabled: bool = True
    voice_activity_detection_enabled: bool = True


class AgentLanguagePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_code: LANG_CODE
    is_default: bool = False
    is_enabled: bool = True
    language_specific_greeting: str | None = Field(default=None, max_length=500)
    language_specific_fallback: str | None = Field(default=None, max_length=500)


class AgentToolPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tool_identifier: str = Field(..., min_length=2, max_length=80)
    is_enabled: bool = True
    approval_required: bool = True
    configuration: dict[str, Any] = Field(default_factory=dict)


class AgentEscalationPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    human_escalation_enabled: bool = True
    max_clarification_attempts: int = Field(default=3, ge=1, le=10)
    escalate_on_repeated_stt_failure: bool = True
    escalate_on_human_request: bool = True
    escalate_on_breakdown: bool = True
    escalate_on_provider_failure: bool = True
    target_role_slug: str = Field(default="dispatcher", max_length=80)


class VoiceAgentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=140)
    slug: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=400)
    agent_type: AgentCategory = AgentCategory.CUSTOM
    agent_category: AgentCategory | None = None
    default_language: LANG_CODE = "en-IN"
    languages: list[LANG_CODE] = Field(default_factory=lambda: ["en-IN"])
    tone: AGENT_TONES = "PROFESSIONAL"
    system_prompt: str = Field(default="", max_length=4000)
    greeting_message: str = Field(default="", max_length=600)
    closing_message: str | None = Field(default=None, max_length=600)
    fallback_message: str | None = Field(default=None, max_length=600)
    llm_provider: Literal["gemini"] = "gemini"
    llm_model: str = Field(default="gemini-2.5-flash", max_length=80)
    temperature: float = Field(default=0.3, ge=0.0, le=2.0)
    maximum_response_tokens: int = Field(default=512, ge=32, le=4096)
    maximum_call_duration_seconds: int = Field(default=300, ge=30, le=3600)
    interruption_enabled: bool = True
    silence_timeout_seconds: int = Field(default=10, ge=2, le=60)
    human_escalation_enabled: bool = True
    stt_provider: Literal["elevenlabs"] = "elevenlabs"
    tts_provider: Literal["elevenlabs"] = "elevenlabs"
    voice_id: str | None = Field(default=None, max_length=120)

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip().lower()
        if not AGENT_SLUG_RE.match(cleaned):
            raise ValueError("Slug must be lowercase alphanumeric with single hyphens.")
        return cleaned


class VoiceAgentUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=140)
    description: str | None = Field(default=None, max_length=400)
    agent_category: AgentCategory | None = None


class AgentDraftUpdateRequest(BaseModel):
    """Updates draft configuration with optional optimistic concurrency `expected_revision`."""

    model_config = ConfigDict(extra="forbid")

    expected_revision: int | None = Field(default=None, ge=1)
    tone: AGENT_TONES | None = None
    system_prompt: str | None = Field(default=None, max_length=4000)
    greeting_message: str | None = Field(default=None, max_length=600)
    closing_message: str | None = Field(default=None, max_length=600)
    fallback_message: str | None = Field(default=None, max_length=600)
    llm_model: str | None = Field(default=None, max_length=80)
    temperature: float | None = Field(default=None, ge=0.0, le=2.0)
    maximum_response_tokens: int | None = Field(default=None, ge=32, le=4096)
    maximum_call_duration_seconds: int | None = Field(default=None, ge=30, le=3600)
    interruption_enabled: bool | None = None
    silence_timeout_seconds: int | None = Field(default=None, ge=2, le=60)
    change_summary: str | None = Field(default=None, max_length=300)
    voice_configuration: VoiceConfigPayload | None = None
    languages: list[AgentLanguagePayload] | None = None
    tools: list[AgentToolPayload] | None = None
    escalation: AgentEscalationPayload | None = None


class AgentRollbackRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    target_version_id: uuid.UUID
    change_summary: str | None = Field(default=None, max_length=300)


class AgentValidationResponse(BaseModel):
    valid: bool
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class AgentVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    agent_id: uuid.UUID
    version_number: int
    version_status: AgentVersionStatus
    tone: str
    system_prompt: str
    greeting_message: str
    closing_message: str | None = None
    fallback_message: str | None = None
    llm_provider: str
    llm_model: str
    temperature: float
    maximum_response_tokens: int
    maximum_call_duration_seconds: int
    interruption_enabled: bool
    silence_timeout_seconds: int
    change_summary: str | None = None
    revision: int
    created_at: datetime
    published_at: datetime | None = None


class AgentConfigurationResponse(BaseModel):
    agent_id: uuid.UUID
    version: AgentVersionResponse
    voice_configuration: VoiceConfigPayload | None = None
    languages: list[AgentLanguagePayload] = Field(default_factory=list)
    tools: list[AgentToolPayload] = Field(default_factory=list)
    escalation: AgentEscalationPayload | None = None


class VoiceAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    agent_type: str
    agent_category: str
    status: AgentStatus
    current_draft_version_id: uuid.UUID | None = None
    published_version_id: uuid.UUID | None = None
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None


class VoiceAgentListResponse(BaseModel):
    items: list[VoiceAgentResponse]
    total: int
    limit: int
    offset: int


class AgentTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    name: str
    description: str
    category: str
    suggested_instructions: str
    suggested_greeting: str
    suggested_tools: list[str]
    default_tone: str


class CreateAgentFromTemplateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=140)
    default_language: LANG_CODE = "en-IN"
