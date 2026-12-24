"""Runtime VoiceAgent configuration resolver supporting PREVIEW, TEST & PRODUCTION."""

import uuid
from dataclasses import dataclass
from enum import StrEnum

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.models.agent_language import AgentLanguage
from app.models.agent_tool import AgentTool
from app.models.agent_version import AgentVersion
from app.models.voice_agent import AgentStatus, VoiceAgent
from app.models.voice_configuration import VoiceConfiguration


class ExecutionMode(StrEnum):
    PREVIEW = "PREVIEW"
    TEST = "TEST"
    PRODUCTION = "PRODUCTION"


@dataclass(frozen=True)
class ResolvedAgentConfiguration:
    """Pinned runtime configuration containing zero API keys or credentials."""

    organization_id: uuid.UUID
    agent_id: uuid.UUID
    agent_name: str
    agent_version_id: uuid.UUID
    version_number: int
    mode: ExecutionMode
    system_prompt: str
    greeting_message: str
    llm_provider: str
    llm_model: str
    temperature: float
    maximum_call_duration_seconds: int
    default_language: str
    enabled_languages: list[str]
    voice_id: str | None
    stt_model: str
    tts_model: str
    enabled_tools: list[str]


class AgentConfigurationResolver:
    """Resolves tenant-scoped pinned agent versions safely without cross-tenant fallback."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def resolve(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        mode: ExecutionMode = ExecutionMode.PRODUCTION,
        pinned_version_id: uuid.UUID | None = None,
    ) -> ResolvedAgentConfiguration:
        agent = (
            await self._session.execute(
                select(VoiceAgent).where(
                    VoiceAgent.id == agent_id,
                    VoiceAgent.organization_id == organization_id,
                    VoiceAgent.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if agent is None:
            raise AppAPIError(
                status_code=404,
                code="AGENT_NOT_FOUND",
                message="Voice agent not found in this organization.",
            )

        if mode == ExecutionMode.PRODUCTION:
            if agent.status != AgentStatus.ACTIVE.value:
                raise AppAPIError(
                    status_code=409,
                    code="AGENT_NOT_ACTIVE",
                    message=f"Agent is {agent.status} and cannot accept production conversations.",
                )
            target_version_id = pinned_version_id or agent.published_version_id
        else:
            target_version_id = (
                pinned_version_id or agent.current_draft_version_id or agent.published_version_id
            )

        if target_version_id is None:
            raise AppAPIError(
                status_code=409,
                code="AGENT_VERSION_MISSING",
                message="No eligible agent version found for this execution mode.",
            )

        version = (
            await self._session.execute(
                select(AgentVersion).where(
                    AgentVersion.id == target_version_id,
                    AgentVersion.organization_id == organization_id,
                    AgentVersion.agent_id == agent.id,
                )
            )
        ).scalar_one_or_none()
        if version is None:
            raise AppAPIError(
                status_code=404,
                code="AGENT_VERSION_NOT_FOUND",
                message="Pinned agent version not found.",
            )

        voice_cfg = (
            await self._session.execute(
                select(VoiceConfiguration).where(
                    VoiceConfiguration.agent_version_id == version.id,
                    VoiceConfiguration.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        langs = list(
            (
                await self._session.execute(
                    select(AgentLanguage).where(
                        AgentLanguage.agent_version_id == version.id,
                        AgentLanguage.organization_id == organization_id,
                        AgentLanguage.is_enabled.is_(True),
                    )
                )
            )
            .scalars()
            .all()
        )
        tools = list(
            (
                await self._session.execute(
                    select(AgentTool).where(
                        AgentTool.agent_version_id == version.id,
                        AgentTool.organization_id == organization_id,
                        AgentTool.is_enabled.is_(True),
                    )
                )
            )
            .scalars()
            .all()
        )

        default_lang = next((x.language_code for x in langs if x.is_default), "en-IN")
        return ResolvedAgentConfiguration(
            organization_id=organization_id,
            agent_id=agent.id,
            agent_name=agent.name,
            agent_version_id=version.id,
            version_number=version.version_number,
            mode=mode,
            system_prompt=version.system_prompt,
            greeting_message=version.greeting_message,
            llm_provider=version.llm_provider,
            llm_model=version.llm_model,
            temperature=version.temperature,
            maximum_call_duration_seconds=version.maximum_call_duration_seconds,
            default_language=default_lang,
            enabled_languages=[x.language_code for x in langs],
            voice_id=voice_cfg.voice_id if voice_cfg else None,
            stt_model=voice_cfg.stt_model if voice_cfg else "scribe_v3",
            tts_model=voice_cfg.tts_model if voice_cfg else "eleven_v3",
            enabled_tools=[t.tool_identifier for t in tools],
        )
