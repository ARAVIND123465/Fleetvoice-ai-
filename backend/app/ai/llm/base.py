"""Provider-agnostic LLM interfaces and immutable response contracts."""

from abc import ABC, abstractmethod
from collections.abc import AsyncIterator, Sequence
from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class LLMMessage:
    """Normalized turn passed cleanly between session memory and LLM providers."""

    role: Literal["user", "model"]
    content: str


@dataclass(frozen=True)
class LLMUsageMetrics:
    """Optional token usage counters reported by upstream model APIs."""

    prompt_tokens: int | None = None
    candidates_tokens: int | None = None
    total_tokens: int | None = None


@dataclass(frozen=True)
class LLMStreamChunk:
    """Incremental text fragment or final usage summary yielded during streamed generation."""

    text_delta: str
    is_final: bool = False
    usage: LLMUsageMetrics | None = None


@dataclass(frozen=True)
class LLMGenerationResult:
    """Completed model response with metadata and latency timing."""

    text: str
    model: str
    latency_ms: int
    usage: LLMUsageMetrics | None = None


class BaseLLMProvider(ABC):
    """Abstract base interface enabling interchangeable or mocked LLM providers."""

    @abstractmethod
    def generate_reply(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> LLMGenerationResult:
        """Generate a single assistant response given system prompt, history, and input."""

    async def stream_reply(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> AsyncIterator[LLMStreamChunk]:
        """Yield incremental text deltas asynchronously; fallback yields complete reply."""
        result = self.generate_reply(
            system_instruction=system_instruction,
            user_message=user_message,
            history=history,
        )
        yield LLMStreamChunk(text_delta=result.text, is_final=True, usage=result.usage)

    def count_tokens(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
    ) -> int | None:
        """Return exact provider token count when available, or None for local estimation."""
        return None
