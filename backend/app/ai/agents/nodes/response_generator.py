"""LangGraph Node 10: Generate sanitized multilingual spoken/text response."""

from collections.abc import Callable
from typing import Any

from langchain_core.messages import AIMessage

from app.ai.agents.prompts.response_prompt import build_agent_response_prompt
from app.ai.agents.state import AgentState
from app.ai.language.language_mapper import BCP47_TO_GEMINI_LANGUAGE
from app.ai.language.language_registry import LanguageRegistry
from app.ai.language.response_validator import (
    sanitize_spoken_reply_text,
    verify_identifiers_preserved,
)
from app.ai.llm.base import BaseLLMProvider, LLMMessage
from app.ai.memory.manager import UnifiedConversationMemoryManager
from app.ai.memory.session_store import InMemoryConversationStore
from app.core.exceptions import AppAPIError
from app.schemas.agent import ApprovalStatus, SafetyStatus, WorkflowStatus

_BLOCKED_REFUSAL_BY_LANG: dict[str, str] = {
    "en-IN": (
        "I can only help with safe FleetVoice AI logistics inquiries and cannot "
        "reveal private settings, run commands, or bypass operator approval."
    ),
    "ta-IN": (
        "பாதுகாப்பான FleetVoice AI லாஜிஸ்டிக்ஸ் உதவிகளை மட்டுமே என்னால் வழங்க முடியும். "
        "ரகசிய தகவல்களையோ அங்கீகாரத் தவிர்ப்பையோ செய்ய முடியாது."
    ),
    "hi-IN": (
        "मैं केवल सुरक्षित FleetVoice AI लॉजिस्टिक्स सहायता दे सकता हूँ और "
        "निजी सेटिंग्स या सुरक्षा अनुमोदन को बायपास नहीं कर सकता।"
    ),
    "kn-IN": (
        "ಸುರಕ್ಷಿತ FleetVoice AI ಲಾಜಿಸ್ಟಿಕ್ಸ್ ಸಹಾಯವನ್ನು ಮಾತ್ರ ನಾನು ನೀಡಬಲ್ಲೆ; "
        "ಖಾಸಗಿ ವಿವರಗಳು ಅಥವಾ ಅನುಮೋದನೆ ನಿಯಮಗಳನ್ನು ಮೀರಲು ಸಾಧ್ಯವಿಲ್ಲ."
    ),
}


def build_response_generator_node(
    *,
    provider: BaseLLMProvider,
    memory_store: InMemoryConversationStore,
    language_registry: LanguageRegistry,
    memory_manager: UnifiedConversationMemoryManager | None = None,
) -> Callable[[AgentState], dict[str, Any]]:
    """Produce final policy-validated multilingual response and update bounded memory."""

    def response_generator_node(state: AgentState) -> dict[str, Any]:
        session_id = str(state["session_id"])
        scope = state.get("trusted_scope", "internal")
        user_text = str(state.get("user_input", ""))
        lang_bcp47 = str(state.get("trusted_response_language") or "en-IN")
        next_step = int(state.get("step_count", 0)) + 1

        if str(state.get("safety_status")) == SafetyStatus.BLOCKED.value:
            blocked_reply = _BLOCKED_REFUSAL_BY_LANG.get(
                lang_bcp47, _BLOCKED_REFUSAL_BY_LANG["en-IN"]
            )
            return {
                "response_text": blocked_reply,
                "messages": [AIMessage(content=blocked_reply)],
                "approval_required": False,
                "approval_status": ApprovalStatus.NOT_REQUIRED.value,
                "workflow_status": WorkflowStatus.SAFETY_BLOCKED.value,
                "step_count": next_step,
            }

        history_turns = list(state.get("trusted_history") or [])
        history = [
            LLMMessage(role="model" if t.get("role") == "model" else "user", content=t["content"])
            for t in history_turns
            if t.get("content")
        ]

        prompt = build_agent_response_prompt(
            response_language_bcp47=lang_bcp47,
            mixed_language_detected=bool(state.get("trusted_mixed_language", False)),
            language_switch_requested=bool(state.get("trusted_language_switched", False)),
            user_text=user_text,
            selected_workflow=str(state.get("selected_workflow", "general_assistant")),
            workflow_status=str(state.get("workflow_status", WorkflowStatus.COMPLETED.value)),
            collected_information=dict(state.get("collected_information") or {}),
            missing_information=list(state.get("missing_information") or []),
            proposed_actions=list(state.get("proposed_actions") or []),
            approval_required=bool(state.get("approval_required", False)),
            safety_status=str(state.get("safety_status", SafetyStatus.SAFE.value)),
            safety_reason=state.get("trusted_safety_reason"),
            public_demo_restricted=scope == "public_demo",
            unsupported_language_requested=state.get("trusted_unsupported_language"),
            confirmation_language=(
                state.get("detected_language")
                if state.get("trusted_confirmation_required")
                else None
            ),
            follow_up_question_hint=state.get("trusted_error_message"),
        )

        if memory_manager is not None and memory_manager.config.enabled:
            ctx_pkg = memory_manager.prepare_turn_context(
                session_id=session_id,
                scope=scope,  # type: ignore[arg-type]
                user_text=user_text,
                trusted_system_instruction=prompt,
                allow_provider_token_count=True,
            )
            effective_prompt = ctx_pkg["trusted_system_instruction"]
            history = [
                LLMMessage(
                    role="model" if m["role"] == "model" else "user",
                    content=m["content"],
                )
                for m in ctx_pkg["history_messages"]
            ]
        else:
            effective_prompt = prompt

        try:
            llm_res = provider.generate_reply(
                system_instruction=effective_prompt,
                user_message=user_text,
                history=history,
            )
        except AppAPIError as exc:
            return {
                "error_code": exc.code,
                "trusted_error_message": exc.message,
                "workflow_status": WorkflowStatus.ERROR.value,
                "step_count": next_step,
            }

        supported_codes = {defn.app_code for defn in language_registry.list_languages()}
        preferred_lang = str(state.get("preferred_language") or lang_bcp47)
        detected_lang = state.get("detected_language")
        lang_source = str(state.get("trusted_language_source") or "session_preference")

        validated = sanitize_spoken_reply_text(
            llm_res.text,
            expected_response_language=lang_bcp47,
            preferred_language=preferred_lang,
            detected_language=detected_lang,
            language_source=lang_source,  # type: ignore[arg-type]
            language_switch_requested=bool(state.get("trusted_language_switched", False)),
            mixed_language_detected=bool(state.get("trusted_mixed_language", False)),
            supported_codes=supported_codes,
        )
        preserved_ids = verify_identifiers_preserved(
            user_text=user_text,
            assistant_reply=validated.response_text,
        )

        merged_usage = dict(state.get("trusted_llm_usage") or {})
        if llm_res.usage is not None:
            merged_usage = {
                "prompt_tokens": (merged_usage.get("prompt_tokens") or 0)
                + (llm_res.usage.prompt_tokens or 0),
                "candidates_tokens": (merged_usage.get("candidates_tokens") or 0)
                + (llm_res.usage.candidates_tokens or 0),
                "total_tokens": (merged_usage.get("total_tokens") or 0)
                + (llm_res.usage.total_tokens or 0),
            }

        if memory_manager is not None and memory_manager.config.enabled:
            memory_manager.sync_post_turn(
                session_id=session_id,
                scope=scope,  # type: ignore[arg-type]
                intent=str(state.get("intent") or "GENERAL_LOGISTICS_QUERY"),
                workflow=str(state.get("selected_workflow") or "general_assistant"),
                workflow_status=str(state.get("workflow_status") or "completed"),
                missing_information=list(state.get("missing_information") or []),
                proposed_actions=list(state.get("proposed_actions") or []),
                response_text=validated.response_text,
                response_language=validated.response_language,
                language_mode=(
                    "auto" if state.get("trusted_selection_mode") == "auto" else "manual"
                ),
                detected_language=detected_lang,
                turn_id=state.get("run_id"),
                delivery_status="generated",
                provider_tokens_used=(merged_usage.get("total_tokens") if merged_usage else None),
            )
        else:
            memory_store.append_turn(
                session_id,
                user_text,
                validated.response_text,
                language=validated.response_language,
                turn_id=state.get("run_id"),
            )

        # Normalize final display language while preserving BCP-47 in trusted field
        _ = BCP47_TO_GEMINI_LANGUAGE.get(validated.response_language, "English")

        return {
            "response_text": validated.response_text,
            "trusted_response_language": validated.response_language,
            "trusted_preserved_identifiers": preserved_ids,
            "trusted_model_name": llm_res.model,
            "trusted_llm_usage": merged_usage or None,
            "messages": [AIMessage(content=validated.response_text)],
            "step_count": next_step,
        }

    return response_generator_node
