"""Token estimation, optional Gemini count_tokens measurement, and budget trimming."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from typing import TYPE_CHECKING

from app.ai.memory.schemas import MemoryMessageRecord

if TYPE_CHECKING:
    from app.ai.llm.base import BaseLLMProvider, LLMMessage


def estimate_text_tokens(text: str) -> int:
    """Conservative multilingual token estimate safe across Latin & Indic scripts."""
    if not text:
        return 0
    # Indic scripts (Tamil/Hindi/Kannada) tokenize more densely (~1.5 chars/token vs 3.5 Latin)
    non_ascii = sum(1 for ch in text if ord(ch) > 127)
    ascii_chars = len(text) - non_ascii
    est = (ascii_chars / 3.4) + (non_ascii / 1.4)
    return max(1, round(est))


def estimate_messages_tokens(messages: Sequence[MemoryMessageRecord]) -> int:
    """Sum token estimates cleanly with small per-turn framing overhead."""
    return sum(estimate_text_tokens(m.content) + 6 for m in messages)


@dataclass(frozen=True)
class TokenBudgetAudit:
    """Reports measured vs locally estimated tokens and headroom availability."""

    tokens: int
    source: str  # "measured" | "estimated"
    within_budget: bool
    available_history_budget: int


class TokenBudgetManager:
    """Manages Gemini context budgets without truncating critical IDs or latest input."""

    def __init__(
        self,
        *,
        max_context_tokens: int = 6000,
        reserved_output_tokens: int = 600,
        provider: BaseLLMProvider | None = None,
    ) -> None:
        self._max_context_tokens = max_context_tokens
        self._reserved_output_tokens = reserved_output_tokens
        self._provider = provider

    @property
    def max_context_tokens(self) -> int:
        return self._max_context_tokens

    def measure_or_estimate(
        self,
        *,
        system_instruction: str,
        user_message: str,
        history: Sequence[LLMMessage],
        allow_provider_count: bool = False,
    ) -> TokenBudgetAudit:
        """Compute exact Gemini token count when enabled and online; else estimate safely."""
        if allow_provider_count and self._provider is not None:
            measured = self._provider.count_tokens(
                system_instruction=system_instruction,
                user_message=user_message,
                history=history,
            )
            if isinstance(measured, int):
                budget = max(128, self._max_context_tokens - self._reserved_output_tokens)
                return TokenBudgetAudit(
                    tokens=measured,
                    source="measured",
                    within_budget=measured <= budget,
                    available_history_budget=max(0, budget - measured),
                )

        est = (
            estimate_text_tokens(system_instruction)
            + estimate_text_tokens(user_message)
            + sum(estimate_text_tokens(m.content) + 6 for m in history)
            + 24
        )
        budget = max(128, self._max_context_tokens - self._reserved_output_tokens)
        return TokenBudgetAudit(
            tokens=est,
            source="estimated",
            within_budget=est <= budget,
            available_history_budget=max(0, budget - est),
        )

    @staticmethod
    def fit_recent_messages_to_budget(
        messages: Sequence[MemoryMessageRecord],
        *,
        history_token_budget: int,
    ) -> list[MemoryMessageRecord]:
        """Retain newest chronological messages while deduplicating adjacent repeats."""
        deduped: list[MemoryMessageRecord] = []
        seen_keys: set[str] = set()
        for msg in messages:
            key = msg.dedup_key or f"{msg.role}:{' '.join(msg.content.lower().split())}"
            if msg.turn_id and f"{msg.turn_id}:{msg.role}" in seen_keys:
                continue
            deduped.append(msg)
            if msg.turn_id:
                seen_keys.add(f"{msg.turn_id}:{msg.role}")
            seen_keys.add(key)

        selected_reversed: list[MemoryMessageRecord] = []
        used = 0
        for msg in reversed(deduped):
            cost = estimate_text_tokens(msg.content) + 6
            if selected_reversed and (used + cost) > max(64, history_token_budget):
                break
            selected_reversed.append(msg)
            used += cost

        selected_reversed.reverse()
        return selected_reversed
