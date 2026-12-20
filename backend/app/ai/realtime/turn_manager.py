"""Explicit 10-state FSM, turn ownership, deduplication & safe cancellation coordinator."""

import asyncio
import secrets
from typing import Any

from app.schemas.realtime import RealtimeState

VALID_REALTIME_TRANSITIONS: dict[RealtimeState, set[RealtimeState]] = {
    "idle": {"connecting", "ended", "error"},
    "connecting": {"listening", "reconnecting", "error", "ended"},
    "listening": {
        "user_speaking",
        "processing",
        "listening",
        "reconnecting",
        "error",
        "ended",
    },
    "user_speaking": {
        "processing",
        "listening",
        "reconnecting",
        "error",
        "ended",
    },
    "processing": {
        "assistant_speaking",
        "interrupted",
        "listening",
        "error",
        "ended",
    },
    "assistant_speaking": {
        "listening",
        "interrupted",
        "error",
        "ended",
    },
    "interrupted": {"listening", "error", "ended"},
    "reconnecting": {"listening", "error", "ended"},
    "error": {"listening", "reconnecting", "ended", "idle"},
    "ended": {"idle", "ended"},
}


class TurnManager:
    """Enforces single active AI generation, turn sequence tracking, and transcript dedup."""

    def __init__(self) -> None:
        self._state: RealtimeState = "idle"
        self._turn_counter: int = 0
        self._audio_stream_counter: int = 0
        self._current_turn_id: str = self._mint_turn_id()
        self._active_generation_turn_id: str | None = None
        self._active_audio_stream_id: int | None = None
        self._active_task: asyncio.Task[Any] | None = None
        self._cancelled_turns: set[str] = set()
        self._last_committed_norm: str = ""
        self._turns_completed: int = 0
        self._muted: bool = False

    def _mint_turn_id(self) -> str:
        self._turn_counter += 1
        return f"turn_{self._turn_counter:04d}_{secrets.token_hex(3)}"

    @property
    def state(self) -> RealtimeState:
        return self._state

    @property
    def current_turn_id(self) -> str:
        return self._current_turn_id

    @property
    def active_audio_stream_id(self) -> int | None:
        return self._active_audio_stream_id

    @property
    def turns_completed(self) -> int:
        return self._turns_completed

    @property
    def muted(self) -> bool:
        return self._muted

    def set_muted(self, muted: bool) -> None:
        self._muted = muted

    def transition(self, next_state: RealtimeState) -> tuple[RealtimeState, RealtimeState]:
        """Validate FSM edge before transitioning; raises ValueError on illegal transition."""
        if next_state == self._state:
            return self._state, self._state
        allowed = VALID_REALTIME_TRANSITIONS.get(self._state, set())
        if next_state not in allowed:
            raise ValueError(f"Illegal realtime state transition: {self._state} -> {next_state}")
        prev = self._state
        self._state = next_state
        return prev, next_state

    def begin_listening_turn(self) -> str:
        """Rotate turn_id and transition to listening cleanly."""
        self._current_turn_id = self._mint_turn_id()
        self._active_generation_turn_id = None
        self._active_audio_stream_id = None
        if self._state in (
            "processing",
            "assistant_speaking",
            "interrupted",
            "connecting",
            "error",
            "reconnecting",
        ):
            self.transition("listening")
        elif self._state == "idle":
            self.transition("connecting")
            self.transition("listening")
        return self._current_turn_id

    def can_accept_commit(self, normalized_text: str) -> bool:
        """Reject overlapping generation requests and duplicate adjacent committed texts."""
        if self._active_task is not None and not self._active_task.done():
            return False
        key = " ".join(normalized_text.lower().split())
        if not key:
            return False
        return key != self._last_committed_norm

    def reserve_generation(self) -> tuple[str, int]:
        """Reserve unique turn_id and audio_stream_id synchronously prior to task launch."""
        turn_id = self._current_turn_id
        self._audio_stream_counter += 1
        stream_id = self._audio_stream_counter
        self._active_generation_turn_id = turn_id
        self._active_audio_stream_id = stream_id
        return turn_id, stream_id

    def attach_generation_task(self, turn_id: str, task: asyncio.Task[Any]) -> None:
        """Bind running asyncio generation Task cleanly if turn is still active."""
        if self._active_generation_turn_id == turn_id:
            self._active_task = task
        elif not task.done():
            task.cancel()

    def start_generation(self, task: asyncio.Task[Any]) -> tuple[str, int]:
        """Reserve and bind a single active Gemini + streaming TTS task cleanly."""
        turn_id, stream_id = self.reserve_generation()
        self._active_task = task
        return turn_id, stream_id

    def mark_turn_committed_text(self, text: str) -> None:
        self._last_committed_norm = " ".join(text.lower().split())
        self._turns_completed += 1

    def clear_dedup_cache(self) -> None:
        """Clear dedup state on explicit session.reset cleanly."""
        self._last_committed_norm = ""
        self._turns_completed = 0

    def is_turn_cancelled(self, turn_id: str) -> bool:
        return turn_id in self._cancelled_turns

    def is_generation_current(self, turn_id: str, stream_id: int | None = None) -> bool:
        if turn_id in self._cancelled_turns:
            return False
        if self._active_generation_turn_id != turn_id:
            return False
        return not (stream_id is not None and self._active_audio_stream_id != stream_id)

    async def interrupt_active_generation(self) -> str | None:
        """Cancel active Gemini/TTS task and blacklist its turn_id from late chunks."""
        target_turn = self._active_generation_turn_id
        if target_turn:
            self._cancelled_turns.add(target_turn)

        task = self._active_task
        self._active_task = None
        self._active_audio_stream_id = None
        self._active_generation_turn_id = None

        if task is not None and not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
            except Exception:
                pass

        return target_turn

    def complete_generation(self, turn_id: str) -> None:
        """Clear active task reference cleanly if still matching completed turn."""
        if self._active_generation_turn_id == turn_id:
            self._active_task = None
            self._active_audio_stream_id = None
            self._active_generation_turn_id = None
