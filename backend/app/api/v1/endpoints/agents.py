"""Protected development endpoints for LangGraph Logistics Agent orchestration."""

from fastapi import APIRouter, Depends, Header, Query, Request

from app.ai.agents.service import AgentOrchestrationService, get_agent_service
from app.schemas.agent import (
    AgentCapabilitiesResponse,
    AgentRunRequest,
    AgentRunResponse,
    AgentRunSummaryResponse,
    AgentSessionResetResponse,
)
from app.schemas.common import ErrorEnvelope

router = APIRouter(prefix="/ai/agents", tags=["AI Agents (LangGraph)"])


@router.get(
    "/capabilities",
    response_model=AgentCapabilitiesResponse,
    summary="Inspect LangGraph agent orchestration capabilities and safety settings",
)
async def get_agent_capabilities(
    agent_service: AgentOrchestrationService = Depends(get_agent_service),  # noqa: B008
) -> AgentCapabilitiesResponse:
    """Return non-sensitive LangGraph capabilities and policy flags."""
    return agent_service.capabilities()


@router.post(
    "/run",
    response_model=AgentRunResponse,
    summary="Execute one turn of the FleetVoice AI LangGraph workflow orchestrator",
    responses={
        403: {"model": ErrorEnvelope, "description": "Agent engine disabled"},
        422: {"model": ErrorEnvelope, "description": "Validation or step limit error"},
        429: {"model": ErrorEnvelope, "description": "Rate limit or concurrency limit exceeded"},
        502: {"model": ErrorEnvelope, "description": "LLM or agent execution failure"},
        504: {"model": ErrorEnvelope, "description": "Graph or provider execution timeout"},
    },
)
async def post_agent_run(
    payload: AgentRunRequest,
    request: Request,
    agent_service: AgentOrchestrationService = Depends(get_agent_service),  # noqa: B008
) -> AgentRunResponse:
    """Run protected LangGraph intent, entity, workflow, policy & approval pipeline."""
    client_host = request.client.host if request.client else "unknown"
    res, _ = await agent_service.run_agent(
        payload,
        client_key=client_host,
        scope="internal",
        raise_on_provider_error=False,
    )
    return res


@router.get(
    "/runs/{run_id}",
    response_model=AgentRunSummaryResponse,
    summary="Inspect sanitized run status bound strictly to owning session_id",
    responses={
        401: {"model": ErrorEnvelope, "description": "Session ownership mismatch"},
        403: {"model": ErrorEnvelope, "description": "Agent engine disabled"},
        404: {"model": ErrorEnvelope, "description": "Run ID not found or expired"},
    },
)
async def get_agent_run(
    run_id: str,
    session_id: str | None = Query(default=None),
    x_agent_session_id: str | None = Header(default=None, alias="X-Agent-Session-ID"),
    agent_service: AgentOrchestrationService = Depends(get_agent_service),  # noqa: B008
) -> AgentRunSummaryResponse:
    """Fetch sanitized status of a run ONLY if caller proves owning session_id."""
    effective_session = x_agent_session_id or session_id
    return agent_service.get_run_summary(
        run_id=run_id,
        session_id=effective_session,
        scope="internal",
    )


@router.post(
    "/sessions/{session_id}/reset",
    response_model=AgentSessionResetResponse,
    summary="Clear temporary agent session memory and LangGraph checkpoints",
)
async def post_agent_session_reset(
    session_id: str,
    agent_service: AgentOrchestrationService = Depends(get_agent_service),  # noqa: B008
) -> AgentSessionResetResponse:
    """Erase bounded in-memory turns and checkpoints for the given session identifier."""
    return agent_service.reset_session(session_id=session_id, scope="internal")
