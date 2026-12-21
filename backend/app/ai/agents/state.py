"""Typed LangGraph agent state with reducers and strict trusted vs untrusted separation."""

from typing import Annotated, Any, Literal, TypedDict

from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages
from pydantic import BaseModel, Field

from app.schemas.agent import (
    AgentIntent,
    ExtractedEntities,
    ProposedAction,
)


def merge_entity_dicts(
    existing: dict[str, Any] | None,
    incoming: dict[str, Any] | None,
) -> dict[str, Any]:
    """Preserve prior non-null entities across turns, or replace cleanly on switch/reset."""
    if incoming and incoming.get("__replace__") is True:
        return {
            key: value
            for key, value in incoming.items()
            if key != "__replace__" and value is not None and value != ""
        }
    merged: dict[str, Any] = dict(existing or {})
    if incoming:
        for key, value in incoming.items():
            if key != "__replace__" and value is not None and value != "":
                merged[key] = value
    return merged


def merge_unique_strings(
    existing: list[str] | None,
    incoming: list[str] | None,
) -> list[str]:
    """Accumulate ordered unique field names cleanly across turns without duplicates."""
    seen: list[str] = list(existing or [])
    for item in incoming or []:
        if item and item not in seen:
            seen.append(item)
    return seen


class IntentAndEntitiesOutput(BaseModel):
    """Structured Gemini output validated strictly before entering trusted workflow logic."""

    intent: AgentIntent = AgentIntent.UNKNOWN
    entities: ExtractedEntities = Field(default_factory=ExtractedEntities)


def coerce_proposed_action(raw: dict[str, Any]) -> ProposedAction:
    """Validate and normalize raw dictionary into strict ProposedAction schema."""
    return ProposedAction.model_validate(raw)


class AgentState(TypedDict, total=False):
    """LangGraph StateGraph state schema separating trusted server fields & untrusted text.

    Untrusted inputs (`user_input`) and LLM extractions (`intent`, `extracted_entities`)
    are explicitly validated by application policies before driving workflow planning or
    setting `approval_required` / `approval_status` / `safety_status`.
    """

    # Core Section 6 state identifiers & messages
    session_id: str
    thread_id: str
    run_id: str
    messages: Annotated[list[AnyMessage], add_messages]

    # Untrusted turn input (validated in input_validation & safety_check)
    user_input: str

    # Language intelligence state
    detected_language: str
    preferred_language: str

    # Classification & entity state (populated/merged with deterministic safeguards)
    intent: str
    extracted_entities: Annotated[dict[str, Any], merge_entity_dicts]

    # Workflow routing & slot tracking
    selected_workflow: str
    collected_information: Annotated[dict[str, Any], merge_entity_dicts]
    missing_information: list[str]
    workflow_status: str

    # Action planning & policy-governed approval gates (no live execution)
    proposed_actions: list[dict[str, Any]]
    tool_results: list[dict[str, Any]]
    approval_required: bool
    approval_status: str
    safety_status: str

    # Final sanitized assistant response & bounded step diagnostics
    response_text: str
    error_code: str | None
    step_count: int

    # Trusted server-controlled context (never overridden by raw user text or LLM output)
    trusted_scope: Literal["internal", "public_demo"]
    trusted_selection_mode: Literal["auto", "manual"]
    trusted_response_language: str
    trusted_mixed_language: bool
    trusted_language_source: str
    trusted_language_switched: bool
    trusted_confirmation_required: bool
    trusted_unsupported_language: str | None
    trusted_stt_detected_language: str | None
    trusted_stt_probability: float | None
    trusted_history: list[dict[str, str]]
    trusted_asked_fields: Annotated[list[str], merge_unique_strings]
    trusted_execution_enabled: bool
    trusted_require_approval: bool
    trusted_approval_payload: dict[str, Any] | None
    trusted_llm_usage: dict[str, Any] | None
    trusted_model_name: str
    trusted_error_message: str | None
    trusted_safety_reason: str | None
    trusted_preserved_identifiers: list[str]
