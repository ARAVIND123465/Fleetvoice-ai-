"""Immutable runtime configuration adapter for LangGraph agent orchestration."""

from dataclasses import dataclass

from app.core.config import Settings


@dataclass(frozen=True)
class AgentRuntimeConfig:
    """Validated, immutable operational caps governing graph execution and safety policies."""

    enabled: bool
    provider: str
    max_graph_steps: int
    timeout_seconds: int
    max_history_messages: int
    checkpoint_enabled: bool
    max_concurrent_runs: int
    tool_execution_enabled: bool
    require_approval: bool
    max_active_runs: int
    session_ttl_seconds: int
    max_input_length: int

    @classmethod
    def from_settings(cls, settings: Settings) -> "AgentRuntimeConfig":
        return cls(
            enabled=settings.AGENT_ENGINE_ENABLED,
            provider=settings.AGENT_ENGINE_PROVIDER,
            max_graph_steps=settings.AGENT_MAX_GRAPH_STEPS,
            timeout_seconds=settings.AGENT_TIMEOUT_SECONDS,
            max_history_messages=settings.AGENT_MAX_HISTORY_MESSAGES,
            checkpoint_enabled=settings.AGENT_CHECKPOINT_ENABLED,
            max_concurrent_runs=settings.AGENT_MAX_CONCURRENT_RUNS,
            tool_execution_enabled=settings.AGENT_TOOL_EXECUTION_ENABLED,
            require_approval=settings.AGENT_REQUIRE_APPROVAL,
            max_active_runs=settings.AGENT_MAX_ACTIVE_RUNS,
            session_ttl_seconds=settings.AGENT_SESSION_TTL_SECONDS,
            max_input_length=settings.AI_MAX_MESSAGE_LENGTH,
        )
