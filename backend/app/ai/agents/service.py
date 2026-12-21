"""High-level LangGraph orchestration service for API, voice & public demo integrations."""

import secrets
import time
from typing import Literal

from fastapi import Request

from app.ai.agents.checkpoints.memory_checkpointer import IsolatedAgentCheckpointManager
from app.ai.agents.configuration import AgentRuntimeConfig
from app.ai.agents.exceptions import AgentDisabledError, AgentExecutionError
from app.ai.agents.graph import build_logistics_agent_graph
from app.ai.agents.orchestrator import LangGraphOrchestrator
from app.ai.agents.registry import INTENT_TO_WORKFLOW, WORKFLOW_HANDLERS
from app.ai.agents.state import AgentState
from app.ai.language.base import LanguageMode
from app.ai.language.context_manager import ConversationLanguageContextManager
from app.ai.language.detector import LanguageDetector
from app.ai.language.language_mapper import (
    BCP47_TO_GEMINI_LANGUAGE,
    normalize_to_app_bcp47,
)
from app.ai.language.language_registry import LanguageRegistry
from app.ai.llm.base import BaseLLMProvider
from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.llm.service import SlidingWindowRateLimiter
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.memory.session_store import InMemoryConversationStore
from app.core.config import Settings, get_settings
from app.core.exceptions import (
    LLMConfigurationError,
    LLMProviderError,
    LLMTimeoutError,
)
from app.schemas.agent import (
    ActionType,
    AgentCapabilitiesResponse,
    AgentIntent,
    AgentRunRequest,
    AgentRunResponse,
    AgentRunSummaryResponse,
    AgentSessionResetResponse,
    ApprovalStatus,
    ProposedAction,
    SafetyStatus,
    WorkflowStatus,
    WorkflowType,
)
from app.schemas.language import MultilingualMetadata


def _map_error_code_to_api_exception(code: str, msg: str | None) -> Exception | None:
    if code == "LLM_NOT_CONFIGURED":
        return LLMConfigurationError(msg or "LLM provider is not properly configured.")
    if code == "LLM_TIMEOUT":
        return LLMTimeoutError(msg or "The AI assistant timed out before completing.")
    if code == "LLM_PROVIDER_ERROR":
        return LLMProviderError(msg or "The AI provider failed to process the request.")
    if code == "AGENT_EXECUTION_ERROR":
        return AgentExecutionError(msg or "Agent workflow failed unexpectedly.")
    return None


class AgentOrchestrationService:
    """Coordinates isolated sessions, policies, LangGraph runs, and sanitized outputs."""

    def __init__(
        self,
        *,
        settings: Settings,
        provider: BaseLLMProvider,
        memory_store: InMemoryConversationStore,
        language_registry: LanguageRegistry,
        language_detector: LanguageDetector,
        language_context: ConversationLanguageContextManager,
        checkpoint_manager: IsolatedAgentCheckpointManager | None = None,
        rate_limiter: SlidingWindowRateLimiter | None = None,
        memory_manager: UnifiedConversationMemoryManager | None = None,
    ) -> None:
        self._settings = settings
        self._config = AgentRuntimeConfig.from_settings(settings)
        self._provider = provider
        self._memory = memory_store
        self._memory_manager = memory_manager or UnifiedConversationMemoryManager(
            settings=settings,
            store=memory_store,
            llm_provider=provider,
        )
        self._lang_registry = language_registry
        self._lang_detector = language_detector
        self._lang_context = language_context
        self._rate_limiter = rate_limiter or SlidingWindowRateLimiter(
            max_requests=settings.AI_RATE_LIMIT_REQUESTS,
            window_seconds=settings.AI_RATE_LIMIT_WINDOW_SECONDS,
        )
        self._checkpoints = checkpoint_manager or IsolatedAgentCheckpointManager(
            checkpoint_enabled=self._config.checkpoint_enabled,
            ttl_seconds=self._config.session_ttl_seconds,
            max_active_sessions=settings.AI_MAX_ACTIVE_SESSIONS,
            max_active_runs=self._config.max_active_runs,
        )
        # Synchronize expiration & reset across shared memory store, checkpoints & languages
        self._memory.attach_linked_managers(
            checkpoint_manager=self._checkpoints,
            language_context=self._lang_context,
        )
        self._graph = build_logistics_agent_graph(
            config=self._config,
            provider=provider,
            memory_store=memory_store,
            language_registry=language_registry,
            language_detector=language_detector,
            language_context=language_context,
            switch_confirmation=settings.LANGUAGE_SWITCH_CONFIRMATION,
            checkpointer=self._checkpoints.checkpointer,
            memory_manager=self._memory_manager,
        )
        self._orchestrator = LangGraphOrchestrator(graph=self._graph, config=self._config)

    @property
    def config(self) -> AgentRuntimeConfig:
        return self._config

    @property
    def graph(self):
        return self._graph

    @property
    def checkpoint_manager(self) -> IsolatedAgentCheckpointManager:
        return self._checkpoints

    @property
    def memory_manager(self) -> UnifiedConversationMemoryManager:
        return self._memory_manager

    def capabilities(self) -> AgentCapabilitiesResponse:
        return AgentCapabilitiesResponse(
            enabled=self._config.enabled,
            provider="langgraph",
            tool_execution_enabled=False,  # Strictly disabled in AI Task 08
            require_approval=self._config.require_approval,
            checkpoint_enabled=self._config.checkpoint_enabled,
            max_graph_steps=self._config.max_graph_steps,
            timeout_seconds=self._config.timeout_seconds,
            max_concurrent_runs=self._config.max_concurrent_runs,
            supported_intents=list(INTENT_TO_WORKFLOW.keys()),
            supported_workflows=list(WORKFLOW_HANDLERS.keys()),
            supported_action_types=list(ActionType),
            supported_languages=[d.app_code for d in self._lang_registry.list_languages()],
        )

    async def run_agent(
        self,
        payload: AgentRunRequest,
        *,
        client_key: str,
        scope: Literal["internal", "public_demo"] = "internal",
        trusted_session_id: str | None = None,
        stt_detected_language: str | None = None,
        stt_probability: float | None = None,
        explicit_selection_mode: LanguageMode | None = None,
        bypass_enabled_gate: bool = False,
        raise_on_provider_error: bool = False,
    ) -> tuple[AgentRunResponse, dict | None]:
        """Run one isolated turn through the compiled LangGraph workflow."""
        if not bypass_enabled_gate and not self._config.enabled:
            raise AgentDisabledError()

        self._rate_limiter.check_or_raise(client_key)

        if trusted_session_id:
            session_id = self._memory.ensure_session(trusted_session_id, scope=scope)
        else:
            session_id = self._memory.resolve_or_create_session(payload.session_id, scope=scope)

        thread_id = self._checkpoints.resolve_thread_id(session_id=session_id, scope=scope)
        self._memory_manager.bind_thread(session_id=session_id, scope=scope, thread_id=thread_id)
        run_id = f"run_{secrets.token_urlsafe(12)}"

        raw_lang = payload.language.strip()
        is_auto = raw_lang.lower() == "auto" or payload.language_mode == "auto"
        selection_mode: LanguageMode = explicit_selection_mode or ("auto" if is_auto else "manual")
        pref_lang = (
            "auto" if is_auto else (normalize_to_app_bcp47(raw_lang, allow_auto=False) or "en-IN")
        )

        initial_state: AgentState = {
            "session_id": session_id,
            "thread_id": thread_id,
            "run_id": run_id,
            "user_input": payload.message,
            "preferred_language": pref_lang,
            "trusted_scope": scope,
            "trusted_selection_mode": selection_mode,
            "trusted_stt_detected_language": stt_detected_language,
            "trusted_stt_probability": stt_probability,
            "trusted_execution_enabled": False,
            "trusted_require_approval": self._config.require_approval,
            "step_count": 0,
        }

        final_state, latency_ms = await self._orchestrator.execute(
            initial_state=initial_state,
            thread_id=thread_id,
        )

        err_code = final_state.get("error_code")
        err_msg = final_state.get("trusted_error_message")
        if raise_on_provider_error and isinstance(err_code, str) and err_code:
            mapped = _map_error_code_to_api_exception(err_code, err_msg)
            if mapped is not None:
                raise mapped

        intent_str = str(final_state.get("intent") or AgentIntent.UNKNOWN.value)
        try:
            intent_enum = AgentIntent(intent_str)
        except ValueError:
            intent_enum = AgentIntent.UNKNOWN

        wf_str = str(final_state.get("selected_workflow") or WorkflowType.GENERAL_ASSISTANT.value)
        try:
            wf_enum = WorkflowType(wf_str)
        except ValueError:
            wf_enum = WorkflowType.GENERAL_ASSISTANT

        status_str = str(final_state.get("workflow_status") or WorkflowStatus.COMPLETED.value)
        try:
            wf_status_enum = WorkflowStatus(status_str)
        except ValueError:
            wf_status_enum = WorkflowStatus.COMPLETED

        app_str = str(final_state.get("approval_status") or ApprovalStatus.NOT_REQUIRED.value)
        try:
            app_status_enum = ApprovalStatus(app_str)
        except ValueError:
            app_status_enum = ApprovalStatus.NOT_REQUIRED

        safety_str = str(final_state.get("safety_status") or SafetyStatus.SAFE.value)
        try:
            safety_enum = SafetyStatus(safety_str)
        except ValueError:
            safety_enum = SafetyStatus.SAFE

        sanitized_actions = [
            ProposedAction.model_validate(item)
            for item in (final_state.get("proposed_actions") or [])
        ]
        response_bcp47 = str(final_state.get("trusted_response_language") or "en-IN")
        missing_info = [str(item) for item in (final_state.get("missing_information") or [])]
        approval_req = bool(final_state.get("approval_required", False))
        response_text = str(final_state.get("response_text") or "")

        multilingual = MultilingualMetadata(
            detected_language=final_state.get("detected_language"),
            preferred_language=str(final_state.get("preferred_language") or response_bcp47),
            response_language=response_bcp47,
            language_source=str(final_state.get("trusted_language_source") or "session_preference"),  # type: ignore[arg-type]
            language_mode=(
                "auto" if final_state.get("trusted_selection_mode") == "auto" else "manual"
            ),
            language_switch_requested=bool(final_state.get("trusted_language_switched", False)),
            language_confirmation_required=bool(
                final_state.get("trusted_confirmation_required", False)
            ),
            mixed_language_detected=bool(final_state.get("trusted_mixed_language", False)),
            detected_language_probability=stt_probability,
            preserved_identifiers=list(final_state.get("trusted_preserved_identifiers") or []),
            unsupported_language_requested=final_state.get("trusted_unsupported_language"),
        )

        # Store strictly sanitized run summary (never prompts, PII, or raw internal graphs)
        summary_record = {
            "run_id": run_id,
            "session_id": session_id,
            "intent": intent_enum.value,
            "workflow": wf_enum.value,
            "workflow_status": wf_status_enum.value,
            "approval_required": approval_req,
            "approval_status": app_status_enum.value,
            "safety_status": safety_enum.value,
            "missing_information": missing_info,
            "sanitized_proposed_actions": [a.model_dump() for a in sanitized_actions],
            "language": response_bcp47,
            "step_count": int(final_state.get("step_count") or 0),
            "latency_ms": latency_ms,
            "created_at_epoch": int(time.time()),
            "error_code": err_code,
        }
        self._checkpoints.record_run(
            run_id=run_id,
            session_id=session_id,
            scope=scope,
            summary=summary_record,
        )

        run_response = AgentRunResponse(
            run_id=run_id,
            session_id=session_id,
            intent=intent_enum,
            workflow=wf_enum,
            workflow_status=wf_status_enum,
            response=response_text,
            language=BCP47_TO_GEMINI_LANGUAGE.get(response_bcp47, response_bcp47),
            missing_information=missing_info,
            sanitized_proposed_actions=sanitized_actions,
            approval_required=approval_req,
            approval_status=app_status_enum,
            safety_status=safety_enum,
            latency_ms=latency_ms,
            multilingual=multilingual,
        )
        return run_response, final_state.get("trusted_llm_usage")

    def get_run_summary(
        self,
        *,
        run_id: str,
        session_id: str | None,
        scope: Literal["internal", "public_demo"] = "internal",
    ) -> AgentRunSummaryResponse:
        """Retrieve sanitized run summary only if session ownership matches."""
        if not self._config.enabled:
            raise AgentDisabledError()
        raw = self._checkpoints.get_run(
            run_id=run_id,
            session_id=session_id,
            scope=scope,
            require_session_match=True,
        )
        return AgentRunSummaryResponse.model_validate(raw)

    def reset_session(
        self,
        *,
        session_id: str,
        scope: Literal["internal", "public_demo"] = "internal",
    ) -> AgentSessionResetResponse:
        """Clear session history, language state, and LangGraph checkpoint cleanly."""
        mem_cleared = self._memory.reset_session(session_id)
        lang_cleared = self._lang_context.reset_session(session_id)
        ckpt_cleared = self._checkpoints.reset_session(session_id=session_id, scope=scope)
        cleared = mem_cleared or lang_cleared or ckpt_cleared
        return AgentSessionResetResponse(
            session_id=session_id,
            cleared=cleared,
            message=(
                "Temporary agent session state and checkpoint memory cleared."
                if cleared
                else "No active agent thread found for this session."
            ),
        )


def build_agent_service(
    settings: Settings | None = None,
    *,
    provider: BaseLLMProvider | None = None,
    memory_store: InMemoryConversationStore | None = None,
    language_registry: LanguageRegistry | None = None,
    language_detector: LanguageDetector | None = None,
    language_context: ConversationLanguageContextManager | None = None,
    memory_manager: UnifiedConversationMemoryManager | None = None,
) -> AgentOrchestrationService:
    """Construct standalone or app-shared LangGraph AgentOrchestrationService."""
    cfg = settings or get_settings()
    reg = language_registry or LanguageRegistry(cfg)
    det = language_detector or LanguageDetector(
        reg, auto_detection_enabled=cfg.AUTO_LANGUAGE_DETECTION
    )
    ctx = language_context or ConversationLanguageContextManager(
        default_language=reg.default_language,
        ttl_seconds=cfg.AGENT_SESSION_TTL_SECONDS,
        max_active_sessions=cfg.AI_MAX_ACTIVE_SESSIONS,
    )
    mem = memory_store or InMemoryConversationStore(
        max_messages_per_session=cfg.AGENT_MAX_HISTORY_MESSAGES,
        ttl_seconds=cfg.AGENT_SESSION_TTL_SECONDS,
        max_active_sessions=cfg.AI_MAX_ACTIVE_SESSIONS,
    )
    llm = provider or GeminiLLMProvider(
        api_key=cfg.GEMINI_API_KEY,
        model=cfg.GEMINI_MODEL,
        temperature=cfg.LLM_TEMPERATURE,
        max_output_tokens=cfg.LLM_MAX_OUTPUT_TOKENS,
        timeout_seconds=cfg.LLM_TIMEOUT_SECONDS,
        max_retries=cfg.LLM_MAX_RETRIES,
    )
    return AgentOrchestrationService(
        settings=cfg,
        provider=llm,
        memory_store=mem,
        language_registry=reg,
        language_detector=det,
        language_context=ctx,
        memory_manager=memory_manager,
    )


def get_agent_service(request: Request) -> AgentOrchestrationService:
    svc = getattr(request.app.state, "agent_service", None)
    if isinstance(svc, AgentOrchestrationService):
        return svc
    app_settings = getattr(request.app.state, "settings", None)
    created = build_agent_service(app_settings if isinstance(app_settings, Settings) else None)
    request.app.state.agent_service = created
    return created
