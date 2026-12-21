"""Logistics chat service orchestrating prompt building, memory, rate limit, and LLM."""

import threading
import time
from collections import deque
from collections.abc import Callable

from fastapi import Request

from app.ai.language.base import LanguageMode
from app.ai.language.context_manager import ConversationLanguageContextManager
from app.ai.language.detector import LanguageDetector
from app.ai.language.language_mapper import (
    BCP47_TO_GEMINI_LANGUAGE,
    normalize_to_app_bcp47,
)
from app.ai.language.language_registry import LanguageRegistry
from app.ai.language.response_validator import (
    sanitize_spoken_reply_text,
    verify_identifiers_preserved,
)
from app.ai.llm.base import BaseLLMProvider, LLMMessage
from app.ai.llm.gemini_provider import GeminiLLMProvider
from app.ai.memory.entity_memory import is_explicit_correction
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.memory.session_store import InMemoryConversationStore
from app.ai.prompts.multilingual_prompt import build_multilingual_logistics_prompt
from app.core.config import Settings, get_settings
from app.core.exceptions import RateLimitExceededError
from app.schemas.chat import ChatRequest, ChatResponse, SessionResetResponse, TokenUsage
from app.schemas.language import MultilingualMetadata


class SlidingWindowRateLimiter:
    """In-memory per-client sliding-window request throttle for development safety."""

    def __init__(self, *, max_requests: int = 30, window_seconds: int = 60) -> None:
        self._max_requests = max_requests
        self._window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def check_or_raise(self, client_key: str) -> None:
        """Record a request hit or raise HTTP 429 when threshold is exceeded."""
        now = time.monotonic()
        cutoff = now - self._window_seconds
        with self._lock:
            bucket = self._hits.setdefault(client_key, deque())
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self._max_requests:
                raise RateLimitExceededError()
            bucket.append(now)


class LogisticsChatService:
    """Stateless orchestration wrapper coordinating bounded memory and LLM provider calls."""

    def __init__(
        self,
        *,
        provider: BaseLLMProvider,
        memory_store: InMemoryConversationStore,
        rate_limiter: SlidingWindowRateLimiter,
        language_registry: LanguageRegistry | None = None,
        language_detector: LanguageDetector | None = None,
        language_context: ConversationLanguageContextManager | None = None,
        switch_confirmation: bool = True,
        prompt_builder: Callable[..., str] | None = None,
        memory_manager: UnifiedConversationMemoryManager | None = None,
    ) -> None:
        self._provider = provider
        self._memory = memory_store
        self._limiter = rate_limiter
        cfg = get_settings()
        self._memory_manager = memory_manager or UnifiedConversationMemoryManager(
            settings=cfg,
            store=memory_store,
            llm_provider=provider,
        )
        self._lang_registry = language_registry or LanguageRegistry(cfg)
        self._lang_detector = language_detector or LanguageDetector(
            self._lang_registry,
            auto_detection_enabled=cfg.AUTO_LANGUAGE_DETECTION,
        )
        self._lang_context = language_context or ConversationLanguageContextManager(
            default_language=self._lang_registry.default_language,
        )
        self._switch_confirmation = switch_confirmation
        self._prompt_builder: Callable[..., str] = (
            prompt_builder or build_multilingual_logistics_prompt
        )

    @property
    def prompt_builder(self) -> Callable[..., str]:
        """Expose configured system prompt builder cleanly to pipelines."""
        return self._prompt_builder

    @property
    def provider(self) -> BaseLLMProvider:
        """Expose configured LLM provider cleanly for streaming orchestrators."""
        return self._provider

    @property
    def memory_store(self) -> InMemoryConversationStore:
        """Expose bounded temporary memory store cleanly across pipelines."""
        return self._memory

    @property
    def language_registry(self) -> LanguageRegistry:
        """Expose configured LanguageRegistry cleanly across endpoints & pipelines."""
        return self._lang_registry

    @property
    def language_detector(self) -> LanguageDetector:
        """Expose deterministic LanguageDetector cleanly across endpoints & pipelines."""
        return self._lang_detector

    @property
    def language_context(self) -> ConversationLanguageContextManager:
        """Expose bounded per-session language context manager."""
        return self._lang_context

    def chat(
        self,
        payload: ChatRequest,
        *,
        client_key: str,
        stt_detected_language: str | None = None,
        stt_probability: float | None = None,
        explicit_selection_mode: LanguageMode | None = None,
    ) -> ChatResponse:
        """Generate a real LLM reply using bounded session history and multilingual guardrails."""
        self._limiter.check_or_raise(client_key)

        req_scope = (
            "public_demo"
            if payload.session_id and payload.session_id.startswith("demo_")
            else "internal"
        )
        session_id = self._memory.resolve_or_create_session(
            payload.session_id,
            scope=req_scope,  # type: ignore[arg-type]
        )
        existing_lang_ctx = self._lang_context.get(session_id)
        confirmed_pref = (
            existing_lang_ctx.last_confirmed_language
            if existing_lang_ctx is not None
            else self._lang_registry.default_language
        )

        raw_req_lang = payload.language.strip()
        is_auto_req = raw_req_lang.lower() == "auto" or payload.language_mode == "auto"
        req_bcp47 = (
            None
            if raw_req_lang.lower() == "auto"
            else normalize_to_app_bcp47(raw_req_lang, allow_auto=True)
        )
        effective_mode: LanguageMode = explicit_selection_mode or (
            "auto" if is_auto_req else "manual"
        )

        detection = self._lang_detector.detect(
            text=payload.message,
            provider_language_code=stt_detected_language,
            provider_probability=stt_probability,
            confirmed_preference=req_bcp47 or confirmed_pref,
            selection_mode=effective_mode,
            switch_confirmation_enabled=self._switch_confirmation,
        )
        decision = self._lang_context.resolve_turn(
            session_id,
            detection=detection,
            explicit_mode=effective_mode,
            explicit_language=req_bcp47,
        )

        turns = self._memory.get_history(session_id)
        history = [
            LLMMessage(
                role="model" if t.role == "model" else "user",
                content=t.content,
            )
            for t in turns
        ]
        system_prompt = self._prompt_builder(
            response_language_bcp47=decision.response_language,
            mixed_language_detected=detection.mixed_language_detected,
            language_switch_requested=decision.switched,
            user_text=payload.message,
            unsupported_language_requested=decision.unsupported_requested_language,
            confirmation_language=(
                detection.detected_language if decision.confirmation_required else None
            ),
        )

        # Route through unified token-budgeted ContextBuilder when enabled cleanly
        scope = "public_demo" if session_id.startswith("demo_") else "internal"
        ctx_pkg = None
        if self._memory_manager.config.enabled:
            is_explicit_correction(payload.message)
            self._memory_manager.record_user_turn_entities(
                session_id=session_id,
                scope=scope,  # type: ignore[arg-type]
                user_text=payload.message,
                validated_entities={},
                language=decision.response_language,
            )
            ctx_pkg = self._memory_manager.prepare_turn_context(
                session_id=session_id,
                scope=scope,  # type: ignore[arg-type]
                user_text=payload.message,
                trusted_system_instruction=system_prompt,
            )
            effective_system_prompt = ctx_pkg["trusted_system_instruction"]
            history = [
                LLMMessage(
                    role="model" if m["role"] == "model" else "user",
                    content=m["content"],
                )
                for m in ctx_pkg["history_messages"]
            ]
        else:
            effective_system_prompt = system_prompt

        result = self._provider.generate_reply(
            system_instruction=effective_system_prompt,
            user_message=payload.message,
            history=history,
        )

        supported_codes = {defn.app_code for defn in self._lang_registry.list_languages()}
        validated = sanitize_spoken_reply_text(
            result.text,
            expected_response_language=decision.response_language,
            preferred_language=decision.preferred_response_language,
            detected_language=detection.detected_language,
            language_source=decision.language_source,
            language_switch_requested=decision.switched,
            mixed_language_detected=detection.mixed_language_detected,
            supported_codes=supported_codes,
        )
        preserved_ids = verify_identifiers_preserved(
            user_text=payload.message,
            assistant_reply=validated.response_text,
        )

        # Persist completed turn pair once in authoritative unified memory
        if self._memory_manager.config.enabled:
            self._memory_manager.sync_post_turn(
                session_id=session_id,
                scope=scope,  # type: ignore[arg-type]
                intent="GENERAL_LOGISTICS_QUERY",
                workflow="general_assistant",
                workflow_status="completed",
                missing_information=[],
                proposed_actions=[],
                response_text=validated.response_text,
                response_language=validated.response_language,
                language_mode=decision.selection_mode,
                detected_language=detection.detected_language,
                delivery_status="delivered_text",
                provider_tokens_used=(
                    result.usage.total_tokens if result.usage is not None else None
                ),
            )
        else:
            self._memory.append_turn(
                session_id,
                payload.message,
                validated.response_text,
                language=validated.response_language,
            )

        usage = (
            TokenUsage(
                prompt_tokens=result.usage.prompt_tokens,
                candidates_tokens=result.usage.candidates_tokens,
                total_tokens=result.usage.total_tokens,
            )
            if result.usage is not None
            else None
        )
        gemini_lang = BCP47_TO_GEMINI_LANGUAGE.get(validated.response_language, "English")

        return ChatResponse(
            session_id=session_id,
            response=validated.response_text,
            language=gemini_lang,
            model=result.model,
            latency_ms=result.latency_ms,
            usage=usage,
            multilingual=MultilingualMetadata(
                detected_language=detection.detected_language,
                preferred_language=decision.preferred_response_language,
                response_language=validated.response_language,
                language_source=decision.language_source,
                language_mode=decision.selection_mode,
                language_switch_requested=decision.switched,
                language_confirmation_required=decision.confirmation_required,
                mixed_language_detected=detection.mixed_language_detected,
                detected_language_probability=detection.provider_probability,
                preserved_identifiers=preserved_ids,
                unsupported_language_requested=decision.unsupported_requested_language,
            ),
        )

    def reset_session(self, session_id: str) -> SessionResetResponse:
        """Clear temporary conversation & language history for the given session identifier."""
        cleared = self._memory.reset_session(session_id)
        self._lang_context.reset_session(session_id)
        return SessionResetResponse(
            session_id=session_id,
            cleared=cleared,
            message=(
                "Temporary conversation memory cleared."
                if cleared
                else "No active session found; nothing stored."
            ),
        )


_chat_service: LogisticsChatService | None = None
_service_lock = threading.Lock()


def build_chat_service(
    settings: Settings | None = None,
    *,
    provider: BaseLLMProvider | None = None,
    memory_store: InMemoryConversationStore | None = None,
    rate_limiter: SlidingWindowRateLimiter | None = None,
) -> LogisticsChatService:
    """Create a LogisticsChatService configured from Pydantic Settings."""
    cfg = settings or get_settings()
    resolved_provider = provider or GeminiLLMProvider(
        api_key=cfg.GEMINI_API_KEY,
        model=cfg.GEMINI_MODEL,
        temperature=cfg.LLM_TEMPERATURE,
        max_output_tokens=cfg.LLM_MAX_OUTPUT_TOKENS,
        timeout_seconds=cfg.LLM_TIMEOUT_SECONDS,
        max_retries=cfg.LLM_MAX_RETRIES,
    )
    resolved_memory = memory_store or InMemoryConversationStore(
        max_messages_per_session=cfg.AI_MEMORY_MAX_MESSAGES,
        ttl_seconds=cfg.AI_MEMORY_TTL_SECONDS,
        max_active_sessions=cfg.AI_MAX_ACTIVE_SESSIONS,
    )
    resolved_limiter = rate_limiter or SlidingWindowRateLimiter(
        max_requests=cfg.AI_RATE_LIMIT_REQUESTS,
        window_seconds=cfg.AI_RATE_LIMIT_WINDOW_SECONDS,
    )
    registry = LanguageRegistry(cfg)
    detector = LanguageDetector(registry, auto_detection_enabled=cfg.AUTO_LANGUAGE_DETECTION)
    lang_context = ConversationLanguageContextManager(
        default_language=registry.default_language,
        ttl_seconds=cfg.AI_MEMORY_TTL_SECONDS,
        max_active_sessions=cfg.AI_MAX_ACTIVE_SESSIONS,
    )
    return LogisticsChatService(
        provider=resolved_provider,
        memory_store=resolved_memory,
        rate_limiter=resolved_limiter,
        language_registry=registry,
        language_detector=detector,
        language_context=lang_context,
        switch_confirmation=cfg.LANGUAGE_SWITCH_CONFIRMATION,
    )


def get_chat_service(request: Request) -> LogisticsChatService:
    """FastAPI dependency resolving the application-scoped chat service cleanly."""
    app_service = getattr(request.app.state, "chat_service", None)
    if isinstance(app_service, LogisticsChatService):
        return app_service

    global _chat_service
    with _service_lock:
        if _chat_service is None:
            _chat_service = build_chat_service()
        return _chat_service


def reset_chat_service_cache() -> None:
    """Reset singleton chat service (used cleanly across isolated tests)."""
    global _chat_service
    with _service_lock:
        _chat_service = None
