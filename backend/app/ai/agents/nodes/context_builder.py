"""LangGraph Node 03: Multilingual context & bounded conversation history builder."""

from collections.abc import Callable
from typing import Any

from app.ai.agents.state import AgentState
from app.ai.language.base import LanguageMode
from app.ai.language.context_manager import ConversationLanguageContextManager
from app.ai.language.detector import LanguageDetector
from app.ai.language.language_mapper import normalize_to_app_bcp47
from app.ai.language.language_registry import LanguageRegistry
from app.ai.language.logistics_glossary import extract_logistics_identifiers
from app.ai.memory.session_store import InMemoryConversationStore


def build_context_builder_node(
    *,
    memory_store: InMemoryConversationStore,
    language_registry: LanguageRegistry,
    language_detector: LanguageDetector,
    language_context: ConversationLanguageContextManager,
    switch_confirmation: bool = True,
    max_history_messages: int = 20,
) -> Callable[[AgentState], dict[str, Any]]:
    """Resolve multilingual state and load bounded session history cleanly."""

    def context_builder_node(state: AgentState) -> dict[str, Any]:
        session_id = str(state["session_id"])
        user_text = str(state.get("user_input", ""))
        raw_pref = str(state.get("preferred_language", "en-IN")).strip()
        explicit_mode: LanguageMode = (
            "auto"
            if state.get("trusted_selection_mode") == "auto" or raw_pref.lower() == "auto"
            else "manual"
        )

        existing_lang_ctx = language_context.get(session_id)
        confirmed_pref = (
            existing_lang_ctx.last_confirmed_language
            if existing_lang_ctx is not None
            else language_registry.default_language
        )
        req_bcp47 = (
            None
            if raw_pref.lower() == "auto"
            else normalize_to_app_bcp47(raw_pref, allow_auto=True)
        )

        detection = language_detector.detect(
            text=user_text,
            provider_language_code=state.get("trusted_stt_detected_language"),
            provider_probability=state.get("trusted_stt_probability"),
            confirmed_preference=req_bcp47 or confirmed_pref,
            selection_mode=explicit_mode,
            switch_confirmation_enabled=switch_confirmation,
        )
        decision = language_context.resolve_turn(
            session_id,
            detection=detection,
            explicit_mode=explicit_mode,
            explicit_language=req_bcp47,
        )

        turns = memory_store.get_history(session_id)[-max_history_messages:]
        history_payload = [
            {"role": "model" if t.role == "model" else "user", "content": t.content} for t in turns
        ]
        preserved_ids = sorted(extract_logistics_identifiers(user_text))

        return {
            "detected_language": detection.detected_language or decision.response_language,
            "preferred_language": decision.preferred_response_language,
            "trusted_response_language": decision.response_language,
            "trusted_selection_mode": decision.selection_mode,
            "trusted_mixed_language": detection.mixed_language_detected,
            "trusted_language_source": decision.language_source,
            "trusted_language_switched": decision.switched,
            "trusted_confirmation_required": decision.confirmation_required,
            "trusted_unsupported_language": decision.unsupported_requested_language,
            "trusted_history": history_payload,
            "trusted_preserved_identifiers": preserved_ids,
            "step_count": int(state.get("step_count", 0)) + 1,
        }

    return context_builder_node
