"""LangGraph Node 04: Gemini structured intent classification with deterministic fallback."""

import json
import re
from collections.abc import Callable
from typing import Any

from pydantic import ValidationError

from app.ai.agents.prompts.intent_prompt import build_intent_extraction_prompt
from app.ai.agents.state import AgentState, IntentAndEntitiesOutput
from app.ai.llm.base import BaseLLMProvider, LLMMessage
from app.core.exceptions import AppAPIError
from app.schemas.agent import AgentIntent, WorkflowStatus

_JSON_OBJECT_RE = re.compile(r"\{.*\}", re.DOTALL)


def _deterministic_multilingual_intent(text: str) -> AgentIntent:
    """Fallback multilingual keyword classification only when model output lacks valid JSON."""
    low = text.lower()
    if any(
        k in low
        for k in (
            "breakdown",
            "engine",
            "tyre",
            "puncture",
            "stopped",
            "stalled",
            "பழுத",
            "நின்னுடுச்சு",
            "खराब",
            "रुक गई",
            "ಕೆಟ್ಟು",
            "ನಿಂತಿದೆ",
        )
    ):
        return AgentIntent.VEHICLE_BREAKDOWN
    if any(
        k in low
        for k in (
            "delay",
            "late",
            "stuck in traffic",
            "தாமத",
            "देरी",
            "लेट",
            "ತಡ",
        )
    ):
        return AgentIntent.DELIVERY_DELAY
    if any(
        k in low
        for k in (
            "warehouse",
            "depot",
            "bay",
            "dock",
            "waiting",
            "unloading",
            "கிடங்கு",
            "गोदाम",
            "ಗೋದಾಮು",
        )
    ):
        return AgentIntent.WAREHOUSE_WAITING
    if any(
        k in low
        for k in (
            "track",
            "where is my shipment",
            "shipment status",
            "eta",
            "shp-",
            "awb-",
            "டிராக்",
            "कहाँ है",
            "ಎಲ್ಲಿದೆ",
        )
    ):
        return AgentIntent.SHIPMENT_TRACKING
    if any(
        k in low
        for k in (
            "check-in",
            "check in",
            "crossed",
            "reached",
            "checkpost",
            "on route",
            "செக்",
            "पहुंच",
            "ತಲುಪಿದೆ",
        )
    ):
        return AgentIntent.DRIVER_CHECK_IN
    if any(k in low for k in ("human", "operator", "dispatcher", "agent", "speak to someone")):
        return AgentIntent.HUMAN_SUPPORT_REQUEST
    if any(
        k in low
        for k in ("speak in tamil", "speak in hindi", "speak in kannada", "switch language")
    ):
        return AgentIntent.LANGUAGE_CHANGE
    if any(k in low for k in ("fleetvoice", "policy", "how does", "help", "support", "vanakkam")):
        return AgentIntent.GENERAL_LOGISTICS_QUERY
    return AgentIntent.UNKNOWN


def parse_structured_intent_payload(raw_text: str) -> IntentAndEntitiesOutput | None:
    """Strictly parse and validate Gemini JSON against IntentAndEntitiesOutput."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?|```$", "", cleaned, flags=re.IGNORECASE | re.MULTILINE)
        cleaned = cleaned.strip()

    candidate = cleaned
    if not candidate.startswith("{"):
        match = _JSON_OBJECT_RE.search(cleaned)
        if not match:
            return None
        candidate = match.group(0)

    try:
        loaded = json.loads(candidate)
        return IntentAndEntitiesOutput.model_validate(loaded)
    except (json.JSONDecodeError, ValidationError, TypeError):
        return None


def build_intent_classifier_node(
    *,
    provider: BaseLLMProvider,
) -> Callable[[AgentState], dict[str, Any]]:
    """Classify user message into validated AgentIntent and cache structured entities."""

    def intent_classifier_node(state: AgentState) -> dict[str, Any]:
        user_text = str(state.get("user_input", ""))
        next_step = int(state.get("step_count", 0)) + 1
        lang_code = str(state.get("trusted_response_language") or "en-IN")
        known_entities = dict(state.get("collected_information") or {})
        history_turns = list(state.get("trusted_history") or [])
        recent_summary = " | ".join(
            f"{t.get('role')}: {t.get('content', '')[:80]}" for t in history_turns[-4:]
        )

        # Preserve ongoing active workflow for slot-filling answers or safety confirmations
        prior_missing = list(state.get("missing_information") or [])
        if prior_missing and len(user_text.split()) <= 15 and state.get("intent"):
            prior_intent_raw = str(state.get("intent"))
            try:
                prior_intent = AgentIntent(prior_intent_raw)
                explicit_new = _deterministic_multilingual_intent(user_text)
                if prior_intent not in (AgentIntent.UNKNOWN, AgentIntent.LANGUAGE_CHANGE) and (
                    explicit_new in (AgentIntent.UNKNOWN, AgentIntent.GENERAL_LOGISTICS_QUERY)
                    or explicit_new == prior_intent
                ):
                    return {
                        "intent": prior_intent.value,
                        "step_count": next_step,
                    }
            except ValueError:
                pass

        prompt = build_intent_extraction_prompt(
            response_language_bcp47=lang_code,
            known_entities=known_entities,
            recent_history_summary=recent_summary,
        )
        history = [
            LLMMessage(role="model" if t.get("role") == "model" else "user", content=t["content"])
            for t in history_turns[-6:]
            if t.get("content")
        ]

        try:
            res = provider.generate_reply(
                system_instruction=prompt,
                user_message=user_text,
                history=history,
            )
        except AppAPIError as exc:
            return {
                "intent": AgentIntent.UNKNOWN.value,
                "error_code": exc.code,
                "trusted_error_message": exc.message,
                "workflow_status": WorkflowStatus.ERROR.value,
                "step_count": next_step,
            }

        parsed = parse_structured_intent_payload(res.text)
        if parsed is not None:
            intent_val = parsed.intent
            extracted_raw = parsed.entities.model_dump(exclude_none=True)
        else:
            intent_val = _deterministic_multilingual_intent(user_text)
            extracted_raw = {}

        usage_dict = (
            {
                "prompt_tokens": res.usage.prompt_tokens,
                "candidates_tokens": res.usage.candidates_tokens,
                "total_tokens": res.usage.total_tokens,
            }
            if res.usage is not None
            else None
        )

        return {
            "intent": intent_val.value,
            "extracted_entities": extracted_raw,
            "trusted_model_name": res.model,
            "trusted_llm_usage": usage_dict,
            "step_count": next_step,
        }

    return intent_classifier_node
