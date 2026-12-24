"""Protected Voice Agent, Version, Configuration & Template API endpoints."""

import uuid

from fastapi import APIRouter, Depends, Header, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppAPIError
from app.core.tenancy import AuthenticatedPrincipal
from app.db.async_session import get_async_db
from app.dependencies.organization import get_current_principal
from app.models.agent_template import AgentTemplate
from app.models.agent_version import AgentVersion
from app.models.voice_agent import AgentCategory, AgentStatus
from app.schemas.voice_agent import (
    AgentConfigurationResponse,
    AgentDraftUpdateRequest,
    AgentRollbackRequest,
    AgentTemplateResponse,
    AgentValidationResponse,
    AgentVersionResponse,
    CreateAgentFromTemplateRequest,
    VoiceAgentCreateRequest,
    VoiceAgentListResponse,
    VoiceAgentResponse,
    VoiceAgentUpdateRequest,
)
from app.services.authorization_service import AuthorizationService
from app.services.voice_agent_service import VoiceAgentService

router = APIRouter(tags=["Voice Agents (DB)"])


def _resolve_org_id(
    principal: AuthenticatedPrincipal,
    x_organization_id: str | None,
) -> uuid.UUID:
    if x_organization_id:
        try:
            org_id = uuid.UUID(x_organization_id)
        except ValueError as exc:
            raise AppAPIError(
                status_code=422, code="INVALID_ORG_ID", message="Invalid organization ID."
            ) from exc
    elif len(principal.authorized_org_ids) == 1:
        org_id = next(iter(principal.authorized_org_ids))
    else:
        raise AppAPIError(
            status_code=422,
            code="ORGANIZATION_CONTEXT_REQUIRED",
            message="Specify X-Organization-ID header for multi-organization principal.",
        )
    if not principal.is_platform_admin and org_id not in principal.authorized_org_ids:
        raise AppAPIError(
            status_code=403,
            code="TENANT_ACCESS_DENIED",
            message="Caller does not have access to this organization.",
        )
    return org_id


@router.post("/voice-agents", response_model=VoiceAgentResponse, status_code=201)
async def create_voice_agent(
    payload: VoiceAgentCreateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.create"
    )
    agent = await VoiceAgentService(session).create_agent(
        organization_id=org_id, payload=payload, actor_user_id=principal.user_id
    )
    return VoiceAgentResponse.model_validate(agent)


@router.get("/voice-agents", response_model=VoiceAgentListResponse)
async def list_voice_agents(
    agent_status: AgentStatus | None = Query(default=None, alias="status"),  # noqa: B008
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentListResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.read"
    )
    items, total = await VoiceAgentService(session).list_agents(
        organization_id=org_id,
        status=agent_status,
        category=category,
        search=search,
        limit=limit,
        offset=offset,
    )
    return VoiceAgentListResponse(
        items=[VoiceAgentResponse.model_validate(x) for x in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/voice-agents/{agent_id}", response_model=VoiceAgentResponse)
async def get_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.read"
    )
    agent = await VoiceAgentService(session).get_agent(organization_id=org_id, agent_id=agent_id)
    return VoiceAgentResponse.model_validate(agent)


@router.patch("/voice-agents/{agent_id}", response_model=VoiceAgentResponse)
async def patch_voice_agent(
    agent_id: uuid.UUID,
    payload: VoiceAgentUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.update"
    )
    agent = await VoiceAgentService(session).update_agent_metadata(
        organization_id=org_id, agent_id=agent_id, payload=payload, actor_user_id=principal.user_id
    )
    return VoiceAgentResponse.model_validate(agent)


@router.delete("/voice-agents/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> Response:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.delete"
    )
    await VoiceAgentService(session).soft_delete(
        organization_id=org_id, agent_id=agent_id, actor_user_id=principal.user_id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/voice-agents/{agent_id}/duplicate", response_model=VoiceAgentResponse, status_code=201
)
async def duplicate_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.create"
    )
    clone = await VoiceAgentService(session).duplicate_agent(
        organization_id=org_id, agent_id=agent_id, actor_user_id=principal.user_id
    )
    return VoiceAgentResponse.model_validate(clone)


@router.post("/voice-agents/{agent_id}/pause", response_model=VoiceAgentResponse)
async def pause_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.update"
    )
    return VoiceAgentResponse.model_validate(
        await VoiceAgentService(session).transition_status(
            organization_id=org_id,
            agent_id=agent_id,
            target=AgentStatus.PAUSED,
            actor_user_id=principal.user_id,
        )
    )


@router.post("/voice-agents/{agent_id}/resume", response_model=VoiceAgentResponse)
async def resume_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.publish"
    )
    return VoiceAgentResponse.model_validate(
        await VoiceAgentService(session).transition_status(
            organization_id=org_id,
            agent_id=agent_id,
            target=AgentStatus.ACTIVE,
            actor_user_id=principal.user_id,
        )
    )


@router.post("/voice-agents/{agent_id}/archive", response_model=VoiceAgentResponse)
async def archive_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.delete"
    )
    return VoiceAgentResponse.model_validate(
        await VoiceAgentService(session).transition_status(
            organization_id=org_id,
            agent_id=agent_id,
            target=AgentStatus.ARCHIVED,
            actor_user_id=principal.user_id,
        )
    )


@router.post("/voice-agents/{agent_id}/restore", response_model=VoiceAgentResponse)
async def restore_voice_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.update"
    )
    return VoiceAgentResponse.model_validate(
        await VoiceAgentService(session).transition_status(
            organization_id=org_id,
            agent_id=agent_id,
            target=AgentStatus.DRAFT,
            actor_user_id=principal.user_id,
        )
    )


@router.get("/voice-agents/{agent_id}/versions", response_model=list[AgentVersionResponse])
async def list_versions(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[AgentVersionResponse]:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.read"
    )
    await VoiceAgentService(session).get_agent(organization_id=org_id, agent_id=agent_id)
    rows = (
        (
            await session.execute(
                select(AgentVersion)
                .where(AgentVersion.organization_id == org_id, AgentVersion.agent_id == agent_id)
                .order_by(AgentVersion.version_number.desc())
            )
        )
        .scalars()
        .all()
    )
    return [AgentVersionResponse.model_validate(r) for r in rows]


@router.post("/voice-agents/{agent_id}/draft", response_model=AgentVersionResponse)
async def create_or_get_draft(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentVersionResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.update"
    )
    ver = await VoiceAgentService(session).ensure_draft_version(
        organization_id=org_id, agent_id=agent_id, actor_user_id=principal.user_id
    )
    return AgentVersionResponse.model_validate(ver)


@router.patch("/voice-agents/{agent_id}/draft", response_model=AgentVersionResponse)
async def patch_draft(
    agent_id: uuid.UUID,
    payload: AgentDraftUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentVersionResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.update"
    )
    ver = await VoiceAgentService(session).update_draft(
        organization_id=org_id,
        agent_id=agent_id,
        payload=payload,
        actor_user_id=principal.user_id,
    )
    return AgentVersionResponse.model_validate(ver)


@router.post("/voice-agents/{agent_id}/validate", response_model=AgentValidationResponse)
async def validate_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentValidationResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.read"
    )
    outcome = await VoiceAgentService(session).validate_draft(
        organization_id=org_id, agent_id=agent_id
    )
    return AgentValidationResponse(
        valid=outcome.valid, errors=outcome.errors, warnings=outcome.warnings
    )


@router.post("/voice-agents/{agent_id}/publish", response_model=AgentVersionResponse)
async def publish_agent(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentVersionResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.publish"
    )
    ver = await VoiceAgentService(session).publish(
        organization_id=org_id, agent_id=agent_id, actor_user_id=principal.user_id
    )
    return AgentVersionResponse.model_validate(ver)


@router.post("/voice-agents/{agent_id}/rollback", response_model=AgentVersionResponse)
async def rollback_agent(
    agent_id: uuid.UUID,
    payload: AgentRollbackRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentVersionResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.publish"
    )
    ver = await VoiceAgentService(session).rollback(
        organization_id=org_id,
        agent_id=agent_id,
        target_version_id=payload.target_version_id,
        actor_user_id=principal.user_id,
        change_summary=payload.change_summary,
    )
    return AgentVersionResponse.model_validate(ver)


@router.get("/voice-agents/{agent_id}/configuration", response_model=AgentConfigurationResponse)
async def get_configuration(
    agent_id: uuid.UUID,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentConfigurationResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.read"
    )
    svc = VoiceAgentService(session)
    ver, vc, langs, tools, esc = await svc.get_configuration(
        organization_id=org_id, agent_id=agent_id
    )
    parts = svc.build_config_payload(ver, vc, langs, tools, esc)
    return AgentConfigurationResponse(
        agent_id=agent_id,
        version=AgentVersionResponse.model_validate(ver),
        **parts,
    )


@router.patch("/voice-agents/{agent_id}/configuration", response_model=AgentVersionResponse)
async def patch_configuration(
    agent_id: uuid.UUID,
    payload: AgentDraftUpdateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentVersionResponse:
    return await patch_draft(agent_id, payload, x_organization_id, principal, session)


@router.get("/agent-templates", response_model=list[AgentTemplateResponse])
async def list_templates(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> list[AgentTemplateResponse]:
    _ = principal
    rows = (
        (
            await session.execute(
                select(AgentTemplate)
                .where(AgentTemplate.is_active.is_(True))
                .order_by(AgentTemplate.name)
            )
        )
        .scalars()
        .all()
    )
    return [AgentTemplateResponse.model_validate(r) for r in rows]


@router.get("/agent-templates/{template_id}", response_model=AgentTemplateResponse)
async def get_template(
    template_id: uuid.UUID,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> AgentTemplateResponse:
    _ = principal
    tpl = (
        await session.execute(select(AgentTemplate).where(AgentTemplate.id == template_id))
    ).scalar_one_or_none()
    if tpl is None:
        raise AppAPIError(status_code=404, code="TEMPLATE_NOT_FOUND", message="Template not found.")
    return AgentTemplateResponse.model_validate(tpl)


@router.post(
    "/agent-templates/{template_id}/create-agent",
    response_model=VoiceAgentResponse,
    status_code=201,
)
async def create_agent_from_template(
    template_id: uuid.UUID,
    payload: CreateAgentFromTemplateRequest,
    x_organization_id: str | None = Header(default=None, alias="X-Organization-ID"),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),  # noqa: B008
    session: AsyncSession = Depends(get_async_db),  # noqa: B008
) -> VoiceAgentResponse:
    org_id = _resolve_org_id(principal, x_organization_id)
    await AuthorizationService(session).require_permission(
        user_id=principal.user_id, organization_id=org_id, permission_code="agents.create"
    )
    tpl = (
        await session.execute(select(AgentTemplate).where(AgentTemplate.id == template_id))
    ).scalar_one_or_none()
    if tpl is None:
        raise AppAPIError(status_code=404, code="TEMPLATE_NOT_FOUND", message="Template not found.")
    agent = await VoiceAgentService(session).create_agent(
        organization_id=org_id,
        payload=VoiceAgentCreateRequest(
            name=payload.name,
            description=tpl.description,
            agent_type=AgentCategory(tpl.category),
            default_language=payload.default_language,
            languages=[payload.default_language],
            tone=tpl.default_tone,  # type: ignore[arg-type]
            system_prompt=tpl.suggested_instructions,
            greeting_message=tpl.suggested_greeting,
        ),
        actor_user_id=principal.user_id,
    )
    return VoiceAgentResponse.model_validate(agent)
