"""Async LangGraph runner enforcing concurrency, timeouts, step limits, and safety."""

import asyncio
import logging
import time
from typing import Any

import anyio
from langgraph.errors import GraphRecursionError

from app.ai.agents.configuration import AgentRuntimeConfig
from app.ai.agents.exceptions import (
    AgentConcurrencyError,
    AgentExecutionError,
    AgentRecursionError,
    AgentTimeoutError,
)
from app.ai.agents.state import AgentState

logger = logging.getLogger("fleetvoice.api.agents.orchestrator")


class LangGraphOrchestrator:
    """Executes compiled LangGraph workflows with concurrency & timeout guarantees."""

    def __init__(self, *, graph: Any, config: AgentRuntimeConfig) -> None:
        self._graph = graph
        self._config = config
        self._active_count = 0
        self._slot_lock = asyncio.Lock()

    @property
    def active_runs(self) -> int:
        return self._active_count

    async def execute(
        self,
        *,
        initial_state: AgentState,
        thread_id: str,
    ) -> tuple[dict[str, Any], int]:
        """Run one graph turn cleanly under step, timeout, and concurrency bounds."""
        async with self._slot_lock:
            if self._active_count >= self._config.max_concurrent_runs:
                raise AgentConcurrencyError()
            self._active_count += 1

        start = time.perf_counter()
        run_config: dict[str, Any] = {
            "recursion_limit": self._config.max_graph_steps,
            "configurable": {"thread_id": thread_id},
        }

        try:
            async with asyncio.timeout(self._config.timeout_seconds):
                ainvoke = getattr(self._graph, "ainvoke", None)
                if callable(ainvoke):
                    result = await ainvoke(initial_state, config=run_config)
                else:
                    result = await anyio.to_thread.run_sync(
                        lambda: self._graph.invoke(initial_state, config=run_config)
                    )
                latency_ms = max(1, round((time.perf_counter() - start) * 1000))
                return dict(result), latency_ms

        except TimeoutError as exc:
            logger.warning("LangGraph execution timed out (run_id=%s)", initial_state.get("run_id"))
            raise AgentTimeoutError() from exc
        except GraphRecursionError as exc:
            logger.warning(
                "LangGraph hit step limit %s (run_id=%s)",
                self._config.max_graph_steps,
                initial_state.get("run_id"),
            )
            raise AgentRecursionError() from exc
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.warning("LangGraph run failed (%s)", type(exc).__name__)
            raise AgentExecutionError() from exc
        finally:
            async with self._slot_lock:
                self._active_count = max(0, self._active_count - 1)
