"""Unified MemoryManager orchestrating short-term, working, entity, summary & workflows."""

from __future__ import annotations

import threading
import time
from typing import TYPE_CHECKING, Any, Literal

from fastapi import Request

from app.ai.memory.base import DeliveryStatus, MemoryConfigSnapshot, MemoryScope

if TYPE_CHECKING:
    from app.ai.llm.base import BaseLLMProvider
from app.ai.memory.context_builder import ContextBuilder
from app.ai.memory.entity_memory import (
    apply_turn_entities,
    extract_regex_logistics_entities,
    is_explicit_correction,
)
from app.ai.memory.language_memory import sync_language_memory
from app.ai.memory.retention_policy import resolve_retention_limits
from app.ai.memory.schemas import ContextPackageTypedDict, UnifiedSessionMemory
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.memory.short_term_memory import append_message_dedup, mark_turn_delivery_status
from app.ai.memory.summarizer import IncrementalConversationSummarizer
from app.ai.memory.token_manager import TokenBudgetManager
from app.ai.memory.workflow_memory import handle_workflow_transition
from app.ai.memory.working_memory import sync_working_memory
from app.core.config import Settings, get_settings
from app.core.exceptions import (
    MemoryDisabledError,
    MemorySessionNotFoundError,
    MemoryUnauthorizedError,
)
from app.schemas.memory import (
    MemoryInspectionResponse,
    MemoryResetResponse,
    MemoryStatsResponse,
    SanitizedMemoryEntity,
    SanitizedMemoryMessage,
)


class UnifiedConversationMemoryManager:
    """Single authoritative orchestrator coordinating all memory layers on shared store."""

    def __init__(
        self,
        *,
        settings: Settings,
        store: InMemoryConversationStore | None = None,
        llm_provider: BaseLLMProvider | None = None,
    ) -> None:
        self._settings = settings
        self._config = MemoryConfigSnapshot.from_settings(settings)
        self._store = store or InMemoryConversationStore(
            max_messages_per_session=self._config.max_recent_messages,
            ttl_seconds=self._config.session_ttl_seconds,
            max_active_sessions=self._config.max_sessions,
            max_message_characters=self._config.max_message_characters,
            demo_ttl_seconds=settings.DEMO_MAX_SESSION_SECONDS + 120,
            demo_max_turns=settings.DEMO_MAX_TURNS,
        )
        self._token_manager = TokenBudgetManager(
            max_context_tokens=self._config.max_context_tokens,
            provider=llm_provider,
        )
        self._summarizer = IncrementalConversationSummarizer(
            provider=llm_provider,
            config=self._config,
        )
        self._context_builder = ContextBuilder(
            config=self._config,
            token_manager=self._token_manager,
            summarizer=self._summarizer,
        )

    @property
    def config(self) -> MemoryConfigSnapshot:
        return self._config

    @property
    def store(self) -> InMemoryConversationStore:
        return self._store

    @property
    def context_builder(self) -> ContextBuilder:
        return self._context_builder

    @property
    def summarizer(self) -> IncrementalConversationSummarizer:
        return self._summarizer

    def _require_enabled(self) -> None:
        if not self._config.enabled:
            raise MemoryDisabledError()

    def ensure_session(
        self,
        session_id: str,
        *,
        scope: MemoryScope = "internal",
        thread_id: str | None = None,
    ) -> UnifiedSessionMemory:
        sid = self._store.ensure_session(session_id, scope=scope)
        rec = self._store.get_session(sid, scope=scope)
        if rec is None:
            raise MemorySessionNotFoundError()
        if thread_id and not rec.thread_id:
            rec.thread_id = thread_id
        return rec

    def bind_thread(self, *, session_id: str, scope: MemoryScope, thread_id: str) -> None:
        rec = self.ensure_session(session_id, scope=scope)
        with self._store.get_session_lock(rec.session_id):
            rec.thread_id = thread_id

    def prepare_turn_context(
        self,
        *,
        session_id: str,
        scope: MemoryScope,
        user_text: str,
        trusted_system_instruction: str,
        trusted_safety_policy: str = "Planning mode only. Human approval required for real ops.",
        allow_provider_token_count: bool = False,
    ) -> ContextPackageTypedDict:
        """Build token-budgeted, injection-isolated Gemini context for current turn."""
        rec = self.ensure_session(session_id, scope=scope)
        with self._store.get_session_lock(rec.session_id):
            return self._context_builder.build_context(
                rec,
                trusted_system_instruction=trusted_system_instruction,
                trusted_safety_policy=trusted_safety_policy,
                current_user_message=user_text,
                allow_provider_token_count=allow_provider_token_count,
            )

    def record_user_turn_entities(
        self,
        *,
        session_id: str,
        scope: MemoryScope,
        user_text: str,
        validated_entities: dict[str, Any],
        turn_id: str | None = None,
        language: str = "en-IN",
        intent: str | None = None,
        workflow: str | None = None,
        unconfirmed_hints: dict[str, Any] | None = None,
    ) -> tuple[list[str], bool, dict[str, Any] | None]:
        """Atomically persist user message, entity updates/corrections & workflow transitions."""
        rec = self.ensure_session(session_id, scope=scope)
        limits = resolve_retention_limits(
            config=self._config,
            scope=scope,
            demo_ttl_seconds=self._settings.DEMO_MAX_SESSION_SECONDS + 120,
            demo_max_turns=self._settings.DEMO_MAX_TURNS,
        )
        with self._store.get_session_lock(rec.session_id):
            switched = False
            restored_info: dict[str, Any] | None = None
            if intent and workflow:
                switched, restored_info = handle_workflow_transition(
                    rec,
                    next_intent=intent,
                    next_workflow=workflow,
                    user_text=user_text,
                )

            msg_rec = append_message_dedup(
                rec,
                role="user",
                content=user_text,
                language=language,
                turn_id=turn_id,
                delivery_status="delivered_text",
                max_message_chars=self._config.max_message_characters,
                max_recent_messages=limits.max_recent_messages,
            )
            corrected = apply_turn_entities(
                rec,
                user_text=user_text,
                validated_entities=validated_entities,
                source_message_id=msg_rec.message_id if msg_rec else None,
                max_entities=limits.max_entities,
                unconfirmed_hints=unconfirmed_hints,
            )
            sync_language_memory(rec, preferred_language=language)
            sync_working_memory(rec, intent=intent, workflow=workflow)
            return corrected, switched, restored_info

    def sync_post_turn(
        self,
        *,
        session_id: str,
        scope: MemoryScope,
        intent: str,
        workflow: str,
        workflow_status: str,
        missing_information: list[str],
        proposed_actions: list[dict[str, Any]],
        response_text: str,
        response_language: str,
        language_mode: Literal["auto", "manual"] = "manual",
        detected_language: str | None = None,
        turn_id: str | None = None,
        delivery_status: DeliveryStatus = "generated",
        provider_tokens_used: int | None = None,
    ) -> None:
        """Synchronize assistant response & workflow completion safely after LLM/graph finishes."""
        rec = self.ensure_session(session_id, scope=scope)
        limits = resolve_retention_limits(
            config=self._config,
            scope=scope,
            demo_ttl_seconds=self._settings.DEMO_MAX_SESSION_SECONDS + 120,
            demo_max_turns=self._settings.DEMO_MAX_TURNS,
        )
        with self._store.get_session_lock(rec.session_id):
            if response_text:
                append_message_dedup(
                    rec,
                    role="assistant",
                    content=response_text,
                    language=response_language,
                    turn_id=turn_id,
                    delivery_status=delivery_status,
                    max_message_chars=self._config.max_message_characters,
                    max_recent_messages=limits.max_recent_messages,
                )
            sync_language_memory(
                rec,
                preferred_language=response_language,
                language_mode=language_mode,
                detected_language=detected_language,
            )
            sync_working_memory(
                rec,
                intent=intent,
                workflow=workflow,
                workflow_status=workflow_status,
                missing_information=missing_information,
                proposed_actions=proposed_actions,
            )
            if isinstance(provider_tokens_used, int) and provider_tokens_used > 0:
                rec.actual_provider_tokens_total += provider_tokens_used

            rec.last_activity_epoch = int(time.time())
            # Trigger summarization gracefully right after turn commit if threshold exceeded
            est_now = sum(len(m.content) // 3 + 6 for m in rec.recent_messages) + (
                rec.summary.token_estimate if rec.summary else 0
            )
            self._summarizer.maybe_summarize_incremental(rec, total_estimated_tokens=est_now)

    def mark_delivery_interrupted(
        self,
        *,
        session_id: str,
        scope: MemoryScope = "internal",
        turn_id: str | None = None,
        partial_text: str | None = None,
    ) -> None:
        """Mark interrupted voice playback so agent does not assume user heard full answer."""
        rec = self._store.get_session(session_id, scope=scope)
        if rec is None:
            return
        with self._store.get_session_lock(session_id):
            mark_turn_delivery_status(
                rec,
                turn_id=turn_id,
                delivery_status="partial_interrupted",
                partial_text=partial_text,
            )

    def mark_audio_delivered(
        self,
        *,
        session_id: str,
        scope: MemoryScope = "internal",
        turn_id: str | None = None,
    ) -> None:
        rec = self._store.get_session(session_id, scope=scope)
        if rec is None:
            return
        with self._store.get_session_lock(session_id):
            mark_turn_delivery_status(
                rec,
                turn_id=turn_id,
                delivery_status="delivered_audio",
            )

    def confirmed_entities_dict(
        self,
        *,
        session_id: str,
        scope: MemoryScope,
    ) -> dict[str, Any]:
        rec = self._store.get_session(session_id, scope=scope)
        if rec is None:
            return {}
        return {k: v.value for k, v in rec.confirmed_entities.items()}

    def preview_correction_and_ids(self, user_text: str) -> tuple[bool, dict[str, Any]]:
        """Expose lightweight deterministic correction & verbatim ID helper to nodes."""
        return is_explicit_correction(user_text), extract_regex_logistics_entities(user_text)

    def record_approval_update(
        self,
        *,
        session_id: str,
        approval_id: str,
        action_type: str,
        approval_status: str,
        execution_status: str,
        escalation_status: str,
        decision_reason: str | None = None,
        reviewed_at: str | None = None,
        execution_result: dict[str, Any] | None = None,
    ) -> None:
        """Persist sanitized approval status into working memory (zero reviewer PII)."""
        rec = self._store.get_session(session_id, scope="internal")
        if rec is None:
            return
        with self._store.get_session_lock(session_id):
            rec.working_memory.pending_proposed_actions = [
                {
                    "approval_id": approval_id,
                    "action_type": action_type,
                    "approval_status": approval_status,
                    "execution_status": execution_status,
                    "escalation_status": escalation_status,
                    "decision_reason": (decision_reason or "")[:200] or None,
                    "reviewed_at": reviewed_at,
                    "simulated_reference_id": (
                        execution_result.get("simulated_reference_id")
                        if isinstance(execution_result, dict)
                        else None
                    ),
                }
            ]
            rec.working_memory.last_updated_epoch = int(time.time())
            rec.last_activity_epoch = int(time.time())

    def _authorize_internal_session(
        self,
        *,
        session_id: str,
        presented_session_id: str | None,
    ) -> UnifiedSessionMemory:
        self._require_enabled()
        if session_id.startswith("demo_"):
            raise MemoryUnauthorizedError(
                "Unrestricted memory inspection is disabled for public demo sessions."
            )
        rec = self._store.get_session(session_id, scope="internal")
        if rec is None:
            raise MemorySessionNotFoundError()
        if presented_session_id and presented_session_id != rec.session_id:
            raise MemoryUnauthorizedError()
        return rec

    def inspect_session(
        self,
        *,
        session_id: str,
        presented_session_id: str | None = None,
    ) -> MemoryInspectionResponse:
        rec = self._authorize_internal_session(
            session_id=session_id,
            presented_session_id=presented_session_id,
        )
        with self._store.get_session_lock(rec.session_id):
            wm = rec.working_memory
            return MemoryInspectionResponse(
                session_id=rec.session_id,
                thread_id=rec.thread_id,
                created_at_epoch=rec.created_at_epoch,
                last_activity_epoch=rec.last_activity_epoch,
                expires_at_epoch=rec.expires_at_epoch,
                recent_messages=[
                    SanitizedMemoryMessage(
                        message_id=m.message_id,
                        turn_id=m.turn_id,
                        role=m.role,
                        content=m.content,
                        language=m.language,
                        timestamp_epoch=m.timestamp_epoch,
                        delivery_status=m.delivery_status,
                    )
                    for m in rec.recent_messages
                ],
                summary_available=rec.summary is not None,
                summary_text=rec.summary.text if rec.summary else None,
                confirmed_entities={
                    k: SanitizedMemoryEntity(
                        entity_type=v.entity_type,
                        value=v.value,
                        original_text=v.original_text,
                        source_message_id=v.source_message_id,
                        confirmation_status=v.confirmation_status,
                        last_updated_epoch=v.last_updated_epoch,
                    )
                    for k, v in rec.confirmed_entities.items()
                },
                unconfirmed_entities={
                    k: SanitizedMemoryEntity(
                        entity_type=v.entity_type,
                        value=v.value,
                        original_text=v.original_text,
                        source_message_id=v.source_message_id,
                        confirmation_status=v.confirmation_status,
                        last_updated_epoch=v.last_updated_epoch,
                    )
                    for k, v in rec.unconfirmed_entities.items()
                },
                current_objective=wm.current_objective,
                active_workflow=wm.active_workflow,
                workflow_status=wm.workflow_status,
                missing_information=list(wm.missing_information),
                pending_proposed_actions=list(wm.pending_proposed_actions),
                language_preference=rec.language_preference,
                language_mode=rec.language_mode,
                context_token_estimate=rec.context_token_estimate,
                token_count_source=rec.token_count_source,
                memory_version=rec.memory_version,
            )

    def get_stats(
        self,
        *,
        session_id: str,
        presented_session_id: str | None = None,
    ) -> MemoryStatsResponse:
        rec = self._authorize_internal_session(
            session_id=session_id,
            presented_session_id=presented_session_id,
        )
        with self._store.get_session_lock(rec.session_id):
            wm = rec.working_memory
            return MemoryStatsResponse(
                session_id=rec.session_id,
                recent_message_count=len(rec.recent_messages),
                confirmed_entity_count=len(rec.confirmed_entities),
                unconfirmed_entity_count=len(rec.unconfirmed_entities),
                estimated_context_tokens=rec.context_token_estimate,
                token_count_source=rec.token_count_source,
                actual_provider_tokens_total=rec.actual_provider_tokens_total,
                summary_available=rec.summary is not None,
                summarization_count=rec.summarization_count,
                last_summarization_latency_ms=rec.last_summarization_latency_ms,
                estimated_tokens_saved=rec.estimated_tokens_saved,
                last_context_build_latency_ms=rec.last_context_build_latency_ms,
                active_workflow=wm.active_workflow,
                workflow_status=wm.workflow_status,
                language_preference=rec.language_preference,
                expires_at_epoch=rec.expires_at_epoch,
                active_sessions_total=self._store.active_session_count(),
                cleanup_eviction_count=self._store.cleanup_eviction_count,
                persistence_enabled=False,
            )

    def reset_session_memory(
        self,
        *,
        session_id: str,
        presented_session_id: str | None = None,
    ) -> MemoryResetResponse:
        self._require_enabled()
        if session_id.startswith("demo_"):
            raise MemoryUnauthorizedError(
                "Use DELETE /api/v1/demo/sessions/{id} for public demo cleanup."
            )
        if presented_session_id and presented_session_id != session_id:
            raise MemoryUnauthorizedError()
        cleared = self._store.reset_session(session_id)
        return MemoryResetResponse(
            session_id=session_id,
            cleared=cleared,
            message=(
                "Session conversation memory, entities, summary, and checkpoints cleared."
                if cleared
                else "No active session memory found for this identifier."
            ),
        )


_memory_manager: UnifiedConversationMemoryManager | None = None
_manager_lock = threading.Lock()


def get_memory_manager(request: Request) -> UnifiedConversationMemoryManager:
    """Resolve app-scoped authoritative UnifiedConversationMemoryManager cleanly."""
    existing = getattr(request.app.state, "memory_manager", None)
    if isinstance(existing, UnifiedConversationMemoryManager):
        return existing

    app_settings = getattr(request.app.state, "settings", None)
    cfg = app_settings if isinstance(app_settings, Settings) else get_settings()
    chat_svc = getattr(request.app.state, "chat_service", None)
    store = getattr(chat_svc, "memory_store", None) if chat_svc is not None else None
    provider = getattr(chat_svc, "provider", None) if chat_svc is not None else None

    mgr = UnifiedConversationMemoryManager(
        settings=cfg,
        store=store if isinstance(store, InMemoryConversationStore) else None,
        llm_provider=provider,
    )
    request.app.state.memory_manager = mgr
    return mgr
