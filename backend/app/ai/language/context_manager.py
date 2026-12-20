"""Bounded in-memory conversation language context preserving history across switches.

LIMITATION: Language context state lives exclusively in single-process Python memory
and clears on server restart or TTL expiration. Durable DB storage belongs to Phase 2.
"""

import threading
import time
from collections import OrderedDict
from dataclasses import dataclass

from app.ai.language.base import (
    LanguageChangeRecord,
    LanguageContextState,
    LanguageDetectionResult,
    LanguageMode,
    LanguageSource,
)


@dataclass(frozen=True)
class ResolvedTurnLanguageDecision:
    """Authoritative per-turn language resolution separating routing from detection metadata."""

    preferred_response_language: str
    response_language: str
    selection_mode: LanguageMode
    language_source: LanguageSource
    switched: bool
    confirmation_required: bool
    unsupported_requested_language: str | None
    context: LanguageContextState


class ConversationLanguageContextManager:
    """Thread-safe LRU + TTL bounded manager for per-session language preferences."""

    def __init__(
        self,
        *,
        default_language: str = "en-IN",
        ttl_seconds: int = 1800,
        max_active_sessions: int = 500,
        max_change_history: int = 10,
    ) -> None:
        self._default_language = default_language
        self._ttl_seconds = ttl_seconds
        self._max_sessions = max_active_sessions
        self._max_change_history = max_change_history
        self._contexts: OrderedDict[str, tuple[float, LanguageContextState]] = OrderedDict()
        self._lock = threading.Lock()

    def _evict_expired(self, now: float) -> None:
        expired = [sid for sid, (ts, _) in self._contexts.items() if (now - ts) > self._ttl_seconds]
        for sid in expired:
            del self._contexts[sid]

    def _ensure_bucket(
        self,
        session_id: str,
        *,
        initial_language: str | None = None,
        selection_mode: LanguageMode | None = None,
    ) -> LanguageContextState:
        now = time.monotonic()
        self._evict_expired(now)
        existing = self._contexts.get(session_id)
        if existing is not None:
            self._contexts.move_to_end(session_id)
            _, state = existing
            self._contexts[session_id] = (now, state)
            return state

        while len(self._contexts) >= self._max_sessions:
            self._contexts.popitem(last=False)

        resolved_init = initial_language or self._default_language
        mode: LanguageMode = selection_mode or "auto"
        state = LanguageContextState(
            session_id=session_id,
            initial_language=resolved_init,
            current_detected_language=None,
            preferred_response_language=resolved_init,
            selection_mode=mode,
            last_confirmed_language=resolved_init,
        )
        self._contexts[session_id] = (now, state)
        return state

    def get(self, session_id: str) -> LanguageContextState | None:
        """Inspect non-expired session language context if present."""
        now = time.monotonic()
        with self._lock:
            self._evict_expired(now)
            item = self._contexts.get(session_id)
            if item is None:
                return None
            self._contexts.move_to_end(session_id)
            _, state = item
            self._contexts[session_id] = (now, state)
            return state

    def init_or_get(
        self,
        session_id: str,
        *,
        initial_language: str | None = None,
        selection_mode: LanguageMode | None = None,
    ) -> LanguageContextState:
        """Retrieve or create bounded language state without resetting text turns."""
        with self._lock:
            return self._ensure_bucket(
                session_id,
                initial_language=initial_language,
                selection_mode=selection_mode,
            )

    def set_preference(
        self,
        session_id: str,
        *,
        preferred_language: str,
        selection_mode: LanguageMode,
        source: LanguageSource = "manual_selection",
        reason: str = "explicit_preference_update",
    ) -> LanguageContextState:
        """Update session language mode or preferred response language preserving history."""
        with self._lock:
            state = self._ensure_bucket(
                session_id,
                initial_language=preferred_language,
                selection_mode=selection_mode,
            )
            prev = state.preferred_response_language
            state.selection_mode = selection_mode
            if preferred_language != prev:
                state.recent_language_changes.append(
                    LanguageChangeRecord(
                        previous_language=prev,
                        new_language=preferred_language,
                        source=source,
                        reason=reason,
                    )
                )
                state.recent_language_changes = state.recent_language_changes[
                    -self._max_change_history :
                ]
            state.preferred_response_language = preferred_language
            state.last_confirmed_language = preferred_language
            state.detected_language_source = source
            return state

    def resolve_turn(
        self,
        session_id: str,
        *,
        detection: LanguageDetectionResult,
        explicit_mode: LanguageMode | None = None,
        explicit_language: str | None = None,
    ) -> ResolvedTurnLanguageDecision:
        """Resolve authoritative response language honoring manual priority & switches."""
        with self._lock:
            state = self._ensure_bucket(
                session_id,
                initial_language=explicit_language or self._default_language,
                selection_mode=explicit_mode or "auto",
            )
            prev = state.preferred_response_language

            if detection.detected_language is not None:
                state.current_detected_language = detection.detected_language
                state.detected_language_source = detection.source

            # 1. Unsupported explicit/detected language -> hold confirmed preference safely
            if detection.unsupported_requested_language is not None:
                return ResolvedTurnLanguageDecision(
                    preferred_response_language=state.preferred_response_language,
                    response_language=state.last_confirmed_language,
                    selection_mode=state.selection_mode,
                    language_source="session_preference",
                    switched=False,
                    confirmation_required=False,
                    unsupported_requested_language=detection.unsupported_requested_language,
                    context=state,
                )

            # 2. Explicit switch command in user message (takes precedence even over earlier choice)
            if detection.switch_requested_language is not None:
                target = detection.switch_requested_language
                switched = target != prev
                if switched:
                    state.recent_language_changes.append(
                        LanguageChangeRecord(
                            previous_language=prev,
                            new_language=target,
                            source="explicit_command",
                            reason="user_spoken_or_typed_switch_command",
                        )
                    )
                    state.recent_language_changes = state.recent_language_changes[
                        -self._max_change_history :
                    ]
                state.preferred_response_language = target
                state.last_confirmed_language = target
                state.selection_mode = "manual"
                state.detected_language_source = "explicit_command"
                return ResolvedTurnLanguageDecision(
                    preferred_response_language=target,
                    response_language=target,
                    selection_mode="manual",
                    language_source="explicit_command",
                    switched=switched,
                    confirmation_required=False,
                    unsupported_requested_language=None,
                    context=state,
                )

            # 3. Manual request override from UI selector
            if explicit_mode == "manual" and explicit_language is not None:
                switched = explicit_language != prev
                if switched:
                    state.recent_language_changes.append(
                        LanguageChangeRecord(
                            previous_language=prev,
                            new_language=explicit_language,
                            source="manual_selection",
                            reason="manual_selector_override",
                        )
                    )
                    state.recent_language_changes = state.recent_language_changes[
                        -self._max_change_history :
                    ]
                state.selection_mode = "manual"
                state.preferred_response_language = explicit_language
                state.last_confirmed_language = explicit_language
                state.detected_language_source = "manual_selection"
                return ResolvedTurnLanguageDecision(
                    preferred_response_language=explicit_language,
                    response_language=explicit_language,
                    selection_mode="manual",
                    language_source="manual_selection",
                    switched=switched,
                    confirmation_required=False,
                    unsupported_requested_language=None,
                    context=state,
                )

            if explicit_mode == "auto":
                state.selection_mode = "auto"

            # 4. Pinned manual session preference ignores automatic drift
            if state.selection_mode == "manual":
                return ResolvedTurnLanguageDecision(
                    preferred_response_language=state.preferred_response_language,
                    response_language=state.preferred_response_language,
                    selection_mode="manual",
                    language_source="manual_selection",
                    switched=False,
                    confirmation_required=False,
                    unsupported_requested_language=None,
                    context=state,
                )

            # 5. Auto-detect uncertain or low-probability -> stay on confirmed language safely
            if detection.requires_confirmation or detection.confidence in ("low", "uncertain"):
                return ResolvedTurnLanguageDecision(
                    preferred_response_language=state.last_confirmed_language,
                    response_language=state.last_confirmed_language,
                    selection_mode="auto",
                    language_source="session_preference",
                    switched=False,
                    confirmation_required=detection.requires_confirmation,
                    unsupported_requested_language=None,
                    context=state,
                )

            # 6. Confident detected language updates auto preference without resetting history
            detected = detection.detected_language or state.last_confirmed_language
            switched = detected != prev
            if switched:
                state.recent_language_changes.append(
                    LanguageChangeRecord(
                        previous_language=prev,
                        new_language=detected,
                        source=detection.source,
                        reason="confident_auto_detection",
                    )
                )
                state.recent_language_changes = state.recent_language_changes[
                    -self._max_change_history :
                ]
            state.preferred_response_language = detected
            state.last_confirmed_language = detected
            state.detected_language_source = detection.source
            return ResolvedTurnLanguageDecision(
                preferred_response_language=detected,
                response_language=detected,
                selection_mode="auto",
                language_source=detection.source,
                switched=switched,
                confirmation_required=False,
                unsupported_requested_language=None,
                context=state,
            )

    def reset_session(self, session_id: str) -> bool:
        """Delete bounded language state when session resets or ends."""
        with self._lock:
            existed = session_id in self._contexts
            self._contexts.pop(session_id, None)
            return existed
