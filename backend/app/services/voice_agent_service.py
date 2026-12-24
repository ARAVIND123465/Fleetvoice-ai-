"""VoiceAgent lifecycle, versioning, validation, publishing, rollback & template service."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.agents.configuration_validator import (
    ValidationOutcome,
    validate_agent_version_for_publish,
)
from app.core.exceptions import AppAPIError
from app.models.agent_escalation import AgentEscalation
from app.models.agent_language import AgentLanguage
from app.models.agent_template import AgentTemplate
from app.models.agent_tool import AgentTool
from app.models.agent_version import AgentVersion, AgentVersionStatus
from app.models.voice_agent import AgentStatus, VoiceAgent
from app.models.voice_configuration import VoiceConfiguration
from app.schemas.voice_agent import (
    AgentDraftUpdateRequest,
    AgentEscalationPayload,
    AgentLanguagePayload,
    AgentToolPayload,
    VoiceAgentCreateRequest,
    VoiceAgentUpdateRequest,
    VoiceConfigPayload,
    normalize_agent_slug,
)

DEFAULT_AGENT_TEMPLATES: tuple[dict, ...] = (
    {
        "slug": "driver-check-in",
        "name": "Driver Check-in Agent",
        "description": "Collect driver availability, location, vehicle condition & progress.",
        "category": "DRIVER_CHECK_IN",
        "suggested_instructions": (
            "You are a logistics voice assistant conducting driver check-ins. "
            "Ask one clear question at a time and confirm shipment IDs."
        ),
        "suggested_greeting": "Hello, this is FleetVoice AI calling for a quick check-in.",
        "suggested_tools": ["driver_lookup", "shipment_lookup", "shipment_status"],
        "default_tone": "FRIENDLY",
    },
    {
        "slug": "shipment-tracking",
        "name": "Shipment Tracking Agent",
        "description": "Assist with shipment status and delivery ETA.",
        "category": "SHIPMENT_TRACKING",
        "suggested_instructions": (
            "Provide shipment status updates using authorized tools only. Never invent ETAs."
        ),
        "suggested_greeting": "Hello, please share your shipment ID so I can check the status.",
        "suggested_tools": ["shipment_lookup", "shipment_status", "eta_calculation"],
        "default_tone": "PROFESSIONAL",
    },
    {
        "slug": "vehicle-breakdown",
        "name": "Vehicle Breakdown Agent",
        "description": "Check driver safety first and propose recovery assistance for approval.",
        "category": "VEHICLE_BREAKDOWN",
        "suggested_instructions": (
            "Always confirm driver safety before asking logistics questions. "
            "Propose recovery options pending dispatcher approval."
        ),
        "suggested_greeting": "Are you safely stopped off the road? Tell me what happened.",
        "suggested_tools": ["breakdown_report", "incident_create", "human_escalation"],
        "default_tone": "CALM",
    },
    {
        "slug": "delivery-delay",
        "name": "Delivery Delay Agent",
        "description": "Handle delayed deliveries and collect revised arrival info.",
        "category": "DELIVERY_DELAY",
        "suggested_instructions": (
            "Collect delay reason and revised ETA, then propose a customer update for approval."
        ),
        "suggested_greeting": "Hello, please tell me about the delay affecting your shipment.",
        "suggested_tools": ["delivery_delay_report", "eta_calculation", "customer_notify"],
        "default_tone": "EMPATHETIC",
    },
    {
        "slug": "warehouse-coordination",
        "name": "Warehouse Coordination Agent",
        "description": "Coordinate loading, unloading, dock availability & waiting times.",
        "category": "WAREHOUSE_COORDINATION",
        "suggested_instructions": (
            "Collect dock number, wait duration, and shipment ID; escalate prolonged delays."
        ),
        "suggested_greeting": "Hello, I can help coordinate your warehouse dock check-in.",
        "suggested_tools": ["warehouse_status_lookup", "human_escalation"],
        "default_tone": "CONCISE",
    },
    {
        "slug": "customer-support",
        "name": "Customer Support Agent",
        "description": "Answer authorized logistics-related questions clearly.",
        "category": "CUSTOMER_SUPPORT",
        "suggested_instructions": (
            "Answer logistics questions politely using confirmed data; escalate unresolved issues."
        ),
        "suggested_greeting": "Welcome to FleetVoice AI support. How can I help you today?",
        "suggested_tools": ["shipment_lookup", "human_escalation"],
        "default_tone": "FRIENDLY",
    },
    {
        "slug": "delivery-confirmation",
        "name": "Delivery Confirmation Agent",
        "description": "Collect delivery confirmation details accurately.",
        "category": "DELIVERY_CONFIRMATION",
        "suggested_instructions": (
            "Confirm shipment ID, recipient availability, and any cargo damage reports."
        ),
        "suggested_greeting": "Hello, I am calling to confirm delivery status for your shipment.",
        "suggested_tools": ["shipment_lookup", "shipment_status"],
        "default_tone": "FORMAL",
    },
)


def _utc_now() -> datetime:
    return datetime.now(UTC)


async def seed_agent_templates(session: AsyncSession) -> list[AgentTemplate]:
    existing = {t.slug: t for t in (await session.execute(select(AgentTemplate))).scalars().all()}
    for item in DEFAULT_AGENT_TEMPLATES:
        if item["slug"] not in existing:
            tpl = AgentTemplate(**item)
            session.add(tpl)
            existing[item["slug"]] = tpl
    await session.flush()
    return list(existing.values())


class VoiceAgentService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_agent(
        self,
        *,
        organization_id: uuid.UUID,
        payload: VoiceAgentCreateRequest,
        actor_user_id: uuid.UUID,
    ) -> VoiceAgent:
        slug = payload.slug or normalize_agent_slug(payload.name)
        dup = (
            await self._session.execute(
                select(VoiceAgent.id).where(
                    VoiceAgent.organization_id == organization_id,
                    VoiceAgent.slug == slug,
                    VoiceAgent.deleted_at.is_(None),
                )
            )
        ).scalar_one_or_none()
        if dup is not None:
            raise AppAPIError(
                status_code=409,
                code="DUPLICATE_AGENT_SLUG",
                message=f"Agent slug '{slug}' already exists in this organization.",
            )

        category = (payload.agent_category or payload.agent_type).value
        agent = VoiceAgent(
            organization_id=organization_id,
            name=payload.name.strip(),
            slug=slug,
            description=payload.description,
            agent_type=payload.agent_type.value,
            agent_category=category,
            status=AgentStatus.DRAFT.value,
            created_by=actor_user_id,
            updated_by=actor_user_id,
        )
        self._session.add(agent)
        await self._session.flush()

        ver = AgentVersion(
            organization_id=organization_id,
            agent_id=agent.id,
            version_number=1,
            version_status=AgentVersionStatus.DRAFT.value,
            tone=payload.tone,
            system_prompt=payload.system_prompt,
            greeting_message=payload.greeting_message,
            closing_message=payload.closing_message,
            fallback_message=payload.fallback_message,
            llm_provider=payload.llm_provider,
            llm_model=payload.llm_model,
            temperature=payload.temperature,
            maximum_response_tokens=payload.maximum_response_tokens,
            maximum_call_duration_seconds=payload.maximum_call_duration_seconds,
            interruption_enabled=payload.interruption_enabled,
            silence_timeout_seconds=payload.silence_timeout_seconds,
            created_by=actor_user_id,
        )
        self._session.add(ver)
        await self._session.flush()

        self._session.add(
            VoiceConfiguration(
                organization_id=organization_id,
                agent_version_id=ver.id,
                stt_provider=payload.stt_provider,
                tts_provider=payload.tts_provider,
                voice_id=payload.voice_id,
                interruption_enabled=payload.interruption_enabled,
            )
        )
        lang_codes = list(dict.fromkeys([payload.default_language, *payload.languages]))
        for code in lang_codes:
            self._session.add(
                AgentLanguage(
                    organization_id=organization_id,
                    agent_version_id=ver.id,
                    language_code=code,
                    is_default=(code == payload.default_language),
                    is_enabled=True,
                )
            )
        self._session.add(
            AgentEscalation(
                organization_id=organization_id,
                agent_version_id=ver.id,
                human_escalation_enabled=payload.human_escalation_enabled,
            )
        )
        agent.current_draft_version_id = ver.id
        await self._session.commit()
        await self._session.refresh(agent)
        return agent

    async def get_agent(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
    ) -> VoiceAgent:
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
                message="Voice agent not found.",
            )
        return agent

    async def list_agents(
        self,
        *,
        organization_id: uuid.UUID,
        status: AgentStatus | None = None,
        category: str | None = None,
        search: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[VoiceAgent], int]:
        stmt = select(VoiceAgent).where(
            VoiceAgent.organization_id == organization_id,
            VoiceAgent.deleted_at.is_(None),
        )
        cnt = select(func.count(VoiceAgent.id)).where(
            VoiceAgent.organization_id == organization_id,
            VoiceAgent.deleted_at.is_(None),
        )
        if status is not None:
            stmt = stmt.where(VoiceAgent.status == status.value)
            cnt = cnt.where(VoiceAgent.status == status.value)
        if category:
            stmt = stmt.where(VoiceAgent.agent_category == category)
            cnt = cnt.where(VoiceAgent.agent_category == category)
        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            filt = or_(
                func.lower(VoiceAgent.name).like(term),
                func.lower(VoiceAgent.slug).like(term),
            )
            stmt = stmt.where(filt)
            cnt = cnt.where(filt)

        total = int((await self._session.execute(cnt)).scalar_one() or 0)
        rows = (
            (
                await self._session.execute(
                    stmt.order_by(VoiceAgent.created_at.desc()).limit(limit).offset(offset)
                )
            )
            .scalars()
            .all()
        )
        return list(rows), total

    async def update_agent_metadata(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        payload: VoiceAgentUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> VoiceAgent:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        for key, value in payload.model_dump(exclude_unset=True).items():
            setattr(agent, key, value.value if hasattr(value, "value") else value)
        agent.updated_by = actor_user_id
        agent.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(agent)
        return agent

    async def transition_status(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        target: AgentStatus,
        actor_user_id: uuid.UUID,
    ) -> VoiceAgent:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        if target == AgentStatus.ACTIVE and agent.published_version_id is None:
            raise AppAPIError(
                status_code=409,
                code="NO_PUBLISHED_VERSION",
                message="Agent must have a published version before becoming ACTIVE.",
            )
        agent.status = target.value
        agent.archived_at = _utc_now() if target == AgentStatus.ARCHIVED else None
        agent.updated_by = actor_user_id
        agent.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(agent)
        return agent

    async def soft_delete(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> None:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        agent.deleted_at = _utc_now()
        agent.status = AgentStatus.ARCHIVED.value
        agent.updated_by = actor_user_id
        await self._session.commit()

    async def _load_version_parts(
        self, organization_id: uuid.UUID, version_id: uuid.UUID
    ) -> tuple[
        AgentVersion,
        VoiceConfiguration | None,
        list[AgentLanguage],
        list[AgentTool],
        AgentEscalation | None,
    ]:
        ver = (
            await self._session.execute(
                select(AgentVersion).where(
                    AgentVersion.id == version_id,
                    AgentVersion.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if ver is None:
            raise AppAPIError(
                status_code=404, code="VERSION_NOT_FOUND", message="Agent version not found."
            )
        voice_cfg = (
            await self._session.execute(
                select(VoiceConfiguration).where(VoiceConfiguration.agent_version_id == ver.id)
            )
        ).scalar_one_or_none()
        langs = list(
            (
                await self._session.execute(
                    select(AgentLanguage).where(AgentLanguage.agent_version_id == ver.id)
                )
            )
            .scalars()
            .all()
        )
        tools = list(
            (
                await self._session.execute(
                    select(AgentTool).where(AgentTool.agent_version_id == ver.id)
                )
            )
            .scalars()
            .all()
        )
        esc = (
            await self._session.execute(
                select(AgentEscalation).where(AgentEscalation.agent_version_id == ver.id)
            )
        ).scalar_one_or_none()
        return ver, voice_cfg, langs, tools, esc

    async def get_configuration(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
    ) -> tuple[
        AgentVersion,
        VoiceConfiguration | None,
        list[AgentLanguage],
        list[AgentTool],
        AgentEscalation | None,
    ]:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        vid = agent.current_draft_version_id or agent.published_version_id
        if vid is None:
            raise AppAPIError(
                status_code=404, code="VERSION_NOT_FOUND", message="No agent version exists."
            )
        return await self._load_version_parts(organization_id, vid)

    async def ensure_draft_version(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> AgentVersion:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        if agent.current_draft_version_id is not None:
            ver, _, _, _, _ = await self._load_version_parts(
                organization_id, agent.current_draft_version_id
            )
            if ver.version_status == AgentVersionStatus.DRAFT.value:
                return ver

        max_num = int(
            (
                await self._session.execute(
                    select(func.coalesce(func.max(AgentVersion.version_number), 0)).where(
                        AgentVersion.agent_id == agent.id
                    )
                )
            ).scalar_one()
            or 0
        )
        new_ver = await self._clone_version(
            organization_id=organization_id,
            agent_id=agent.id,
            source_version_id=agent.published_version_id,
            new_version_number=max_num + 1,
            status=AgentVersionStatus.DRAFT,
            actor_user_id=actor_user_id,
        )
        agent.current_draft_version_id = new_ver.id
        await self._session.commit()
        await self._session.refresh(new_ver)
        return new_ver

    async def _clone_version(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        source_version_id: uuid.UUID | None,
        new_version_number: int,
        status: AgentVersionStatus,
        actor_user_id: uuid.UUID,
        change_summary: str | None = None,
    ) -> AgentVersion:
        if source_version_id is not None:
            src, vcfg, langs, tools, esc = await self._load_version_parts(
                organization_id, source_version_id
            )
            new_ver = AgentVersion(
                organization_id=organization_id,
                agent_id=agent_id,
                version_number=new_version_number,
                version_status=status.value,
                tone=src.tone,
                system_prompt=src.system_prompt,
                greeting_message=src.greeting_message,
                closing_message=src.closing_message,
                fallback_message=src.fallback_message,
                llm_provider=src.llm_provider,
                llm_model=src.llm_model,
                temperature=src.temperature,
                maximum_response_tokens=src.maximum_response_tokens,
                maximum_call_duration_seconds=src.maximum_call_duration_seconds,
                interruption_enabled=src.interruption_enabled,
                silence_timeout_seconds=src.silence_timeout_seconds,
                change_summary=change_summary,
                created_by=actor_user_id,
                published_by=actor_user_id if status == AgentVersionStatus.PUBLISHED else None,
                published_at=_utc_now() if status == AgentVersionStatus.PUBLISHED else None,
            )
            self._session.add(new_ver)
            await self._session.flush()
            if vcfg is not None:
                self._session.add(
                    VoiceConfiguration(
                        organization_id=organization_id,
                        agent_version_id=new_ver.id,
                        stt_provider=vcfg.stt_provider,
                        stt_model=vcfg.stt_model,
                        tts_provider=vcfg.tts_provider,
                        tts_model=vcfg.tts_model,
                        voice_id=vcfg.voice_id,
                        voice_display_name=vcfg.voice_display_name,
                        speaking_speed=vcfg.speaking_speed,
                        stability=vcfg.stability,
                        similarity_boost=vcfg.similarity_boost,
                        style=vcfg.style,
                        output_audio_format=vcfg.output_audio_format,
                        interruption_enabled=vcfg.interruption_enabled,
                        voice_activity_detection_enabled=vcfg.voice_activity_detection_enabled,
                    )
                )
            for lang in langs:
                self._session.add(
                    AgentLanguage(
                        organization_id=organization_id,
                        agent_version_id=new_ver.id,
                        language_code=lang.language_code,
                        is_default=lang.is_default,
                        is_enabled=lang.is_enabled,
                        language_specific_greeting=lang.language_specific_greeting,
                        language_specific_fallback=lang.language_specific_fallback,
                    )
                )
            for tool in tools:
                self._session.add(
                    AgentTool(
                        organization_id=organization_id,
                        agent_version_id=new_ver.id,
                        tool_identifier=tool.tool_identifier,
                        is_enabled=tool.is_enabled,
                        approval_required=tool.approval_required,
                        configuration=dict(tool.configuration),
                    )
                )
            if esc is not None:
                self._session.add(
                    AgentEscalation(
                        organization_id=organization_id,
                        agent_version_id=new_ver.id,
                        human_escalation_enabled=esc.human_escalation_enabled,
                        max_clarification_attempts=esc.max_clarification_attempts,
                        escalate_on_repeated_stt_failure=esc.escalate_on_repeated_stt_failure,
                        escalate_on_human_request=esc.escalate_on_human_request,
                        escalate_on_breakdown=esc.escalate_on_breakdown,
                        escalate_on_provider_failure=esc.escalate_on_provider_failure,
                        target_role_slug=esc.target_role_slug,
                    )
                )
            await self._session.flush()
            return new_ver

        blank = AgentVersion(
            organization_id=organization_id,
            agent_id=agent_id,
            version_number=new_version_number,
            version_status=status.value,
            created_by=actor_user_id,
        )
        self._session.add(blank)
        await self._session.flush()
        return blank

    async def update_draft(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        payload: AgentDraftUpdateRequest,
        actor_user_id: uuid.UUID,
    ) -> AgentVersion:
        draft = await self.ensure_draft_version(
            organization_id=organization_id,
            agent_id=agent_id,
            actor_user_id=actor_user_id,
        )
        if draft.version_status != AgentVersionStatus.DRAFT.value:
            raise AppAPIError(
                status_code=409,
                code="VERSION_IMMUTABLE",
                message="Published versions are immutable.",
            )
        if payload.expected_revision is not None and draft.revision != payload.expected_revision:
            raise AppAPIError(
                status_code=409,
                code="REVISION_CONFLICT",
                message="Draft revision mismatch; reload before saving.",
            )

        scalar_fields = (
            "tone",
            "system_prompt",
            "greeting_message",
            "closing_message",
            "fallback_message",
            "llm_model",
            "temperature",
            "maximum_response_tokens",
            "maximum_call_duration_seconds",
            "interruption_enabled",
            "silence_timeout_seconds",
            "change_summary",
        )
        updates = payload.model_dump(exclude_unset=True)
        for field in scalar_fields:
            if field in updates:
                setattr(draft, field, updates[field])

        if payload.voice_configuration is not None:
            existing_vc = (
                await self._session.execute(
                    select(VoiceConfiguration).where(
                        VoiceConfiguration.agent_version_id == draft.id
                    )
                )
            ).scalar_one_or_none()
            vc_data = payload.voice_configuration.model_dump()
            if existing_vc is None:
                self._session.add(
                    VoiceConfiguration(
                        organization_id=organization_id,
                        agent_version_id=draft.id,
                        **vc_data,
                    )
                )
            else:
                for k, v in vc_data.items():
                    setattr(existing_vc, k, v)

        if payload.languages is not None:
            await self._session.execute(
                delete(AgentLanguage).where(AgentLanguage.agent_version_id == draft.id)
            )
            for lang in payload.languages:
                self._session.add(
                    AgentLanguage(
                        organization_id=organization_id,
                        agent_version_id=draft.id,
                        **lang.model_dump(),
                    )
                )

        if payload.tools is not None:
            await self._session.execute(
                delete(AgentTool).where(AgentTool.agent_version_id == draft.id)
            )
            for tool in payload.tools:
                self._session.add(
                    AgentTool(
                        organization_id=organization_id,
                        agent_version_id=draft.id,
                        **tool.model_dump(),
                    )
                )

        if payload.escalation is not None:
            existing_esc = (
                await self._session.execute(
                    select(AgentEscalation).where(AgentEscalation.agent_version_id == draft.id)
                )
            ).scalar_one_or_none()
            esc_data = payload.escalation.model_dump()
            if existing_esc is None:
                self._session.add(
                    AgentEscalation(
                        organization_id=organization_id,
                        agent_version_id=draft.id,
                        **esc_data,
                    )
                )
            else:
                for k, v in esc_data.items():
                    setattr(existing_esc, k, v)

        draft.revision += 1
        await self._session.commit()
        await self._session.refresh(draft)
        return draft

    async def validate_draft(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
    ) -> ValidationOutcome:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        vid = agent.current_draft_version_id or agent.published_version_id
        if vid is None:
            return ValidationOutcome(valid=False, errors=["No version found."], warnings=[])
        ver, vc, langs, tools, _ = await self._load_version_parts(organization_id, vid)
        return validate_agent_version_for_publish(
            version=ver,
            voice_config=vc,
            languages=langs,
            tools=tools,
        )

    async def publish(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> AgentVersion:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        if agent.current_draft_version_id is None:
            raise AppAPIError(
                status_code=409,
                code="NO_DRAFT_VERSION",
                message="No draft version available to publish.",
            )
        draft, vc, langs, tools, _ = await self._load_version_parts(
            organization_id, agent.current_draft_version_id
        )
        outcome = validate_agent_version_for_publish(
            version=draft,
            voice_config=vc,
            languages=langs,
            tools=tools,
        )
        if not outcome.valid:
            raise AppAPIError(
                status_code=422,
                code="AGENT_VALIDATION_FAILED",
                message="; ".join(outcome.errors),
            )
        draft.version_status = AgentVersionStatus.PUBLISHED.value
        draft.published_by = actor_user_id
        draft.published_at = _utc_now()
        agent.published_version_id = draft.id
        agent.current_draft_version_id = None
        agent.status = AgentStatus.ACTIVE.value
        agent.updated_by = actor_user_id
        agent.updated_at = _utc_now()
        await self._session.commit()
        await self._session.refresh(draft)
        return draft

    async def rollback(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        target_version_id: uuid.UUID,
        actor_user_id: uuid.UUID,
        change_summary: str | None = None,
    ) -> AgentVersion:
        agent = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        # Ensure target version belongs to this agent & org
        src, _, _, _, _ = await self._load_version_parts(organization_id, target_version_id)
        if src.agent_id != agent.id:
            raise AppAPIError(
                status_code=404,
                code="VERSION_NOT_FOUND",
                message="Target version does not belong to this agent.",
            )
        max_num = int(
            (
                await self._session.execute(
                    select(func.coalesce(func.max(AgentVersion.version_number), 0)).where(
                        AgentVersion.agent_id == agent.id
                    )
                )
            ).scalar_one()
            or 0
        )
        new_pub = await self._clone_version(
            organization_id=organization_id,
            agent_id=agent.id,
            source_version_id=target_version_id,
            new_version_number=max_num + 1,
            status=AgentVersionStatus.PUBLISHED,
            actor_user_id=actor_user_id,
            change_summary=change_summary or f"Rollback from version {src.version_number}",
        )
        agent.published_version_id = new_pub.id
        agent.status = AgentStatus.ACTIVE.value
        agent.updated_by = actor_user_id
        await self._session.commit()
        await self._session.refresh(new_pub)
        return new_pub

    async def duplicate_agent(
        self,
        *,
        organization_id: uuid.UUID,
        agent_id: uuid.UUID,
        actor_user_id: uuid.UUID,
    ) -> VoiceAgent:
        src = await self.get_agent(organization_id=organization_id, agent_id=agent_id)
        new_slug = f"{src.slug}-copy-{uuid.uuid4().hex[:6]}"
        clone = VoiceAgent(
            organization_id=organization_id,
            name=f"{src.name} (Copy)",
            slug=new_slug,
            description=src.description,
            agent_type=src.agent_type,
            agent_category=src.agent_category,
            status=AgentStatus.DRAFT.value,
            created_by=actor_user_id,
            updated_by=actor_user_id,
        )
        self._session.add(clone)
        await self._session.flush()
        src_ver_id = src.published_version_id or src.current_draft_version_id
        new_ver = await self._clone_version(
            organization_id=organization_id,
            agent_id=clone.id,
            source_version_id=src_ver_id,
            new_version_number=1,
            status=AgentVersionStatus.DRAFT,
            actor_user_id=actor_user_id,
            change_summary=f"Duplicated from {src.slug}",
        )
        clone.current_draft_version_id = new_ver.id
        await self._session.commit()
        await self._session.refresh(clone)
        return clone

    @staticmethod
    def build_config_payload(
        ver: AgentVersion,
        vc: VoiceConfiguration | None,
        langs: list[AgentLanguage],
        tools: list[AgentTool],
        esc: AgentEscalation | None,
    ) -> dict:
        return {
            "voice_configuration": (
                VoiceConfigPayload(
                    stt_provider="elevenlabs",
                    stt_model=vc.stt_model,
                    tts_provider="elevenlabs",
                    tts_model=vc.tts_model,
                    voice_id=vc.voice_id,
                    voice_display_name=vc.voice_display_name,
                    speaking_speed=vc.speaking_speed,
                    stability=vc.stability,
                    similarity_boost=vc.similarity_boost,
                    style=vc.style,
                    output_audio_format=vc.output_audio_format,
                    interruption_enabled=vc.interruption_enabled,
                    voice_activity_detection_enabled=vc.voice_activity_detection_enabled,
                )
                if vc
                else None
            ),
            "languages": [
                AgentLanguagePayload(
                    language_code=lang.language_code,  # type: ignore[arg-type]
                    is_default=lang.is_default,
                    is_enabled=lang.is_enabled,
                    language_specific_greeting=lang.language_specific_greeting,
                    language_specific_fallback=lang.language_specific_fallback,
                )
                for lang in langs
            ],
            "tools": [
                AgentToolPayload(
                    tool_identifier=t.tool_identifier,
                    is_enabled=t.is_enabled,
                    approval_required=t.approval_required,
                    configuration=t.configuration,
                )
                for t in tools
            ],
            "escalation": (
                AgentEscalationPayload(
                    human_escalation_enabled=esc.human_escalation_enabled,
                    max_clarification_attempts=esc.max_clarification_attempts,
                    escalate_on_repeated_stt_failure=esc.escalate_on_repeated_stt_failure,
                    escalate_on_human_request=esc.escalate_on_human_request,
                    escalate_on_breakdown=esc.escalate_on_breakdown,
                    escalate_on_provider_failure=esc.escalate_on_provider_failure,
                    target_role_slug=esc.target_role_slug,
                )
                if esc
                else None
            ),
        }
