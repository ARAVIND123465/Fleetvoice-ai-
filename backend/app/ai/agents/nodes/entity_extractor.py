"""LangGraph Node 05: Deterministic logistics entity normalization & verification."""

import re
from collections.abc import Callable
from typing import Any

from app.ai.agents.state import AgentState
from app.ai.memory.entity_memory import is_explicit_correction
from app.ai.memory.manager import UnifiedConversationMemoryManager

_VEHICLE_ID_RE = re.compile(
    r"\b([A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4}|TRK[-_]?\d{2,6})\b",
    re.IGNORECASE,
)
_SHIPMENT_ID_RE = re.compile(
    r"\b((?:SHP|AWB|ORD|TRIP)[-_]?\d{2,8})\b",
    re.IGNORECASE,
)
_DELAY_DURATION_RE = re.compile(
    r"\b(\d+\s*(?:minutes?|mins?|hours?|hrs?|நிமிட\S*|மணி|मिनट|घंट\S*|ನಿಮಿಷ\S*|ಗಂಟೆ\S*))\b",
    re.IGNORECASE,
)
_KNOWN_LOCATIONS: tuple[str, ...] = (
    "Bengaluru",
    "Bangalore",
    "Chennai",
    "Coimbatore",
    "Salem",
    "Hosur",
    "Hyderabad",
    "Kochi",
    "Madurai",
    "Sriperumbudur",
    "Peenya",
    "Oragadam",
    "Krishnagiri",
    "Electronic City",
)
_SAFE_PARKED_POS_RE = re.compile(
    r"\b(yes[, ]*(i am |i'm |we are )?(safely )?parked|safely parked|parked safely|"
    r"pulled over|on the shoulder|off the road)\b|"
    r"(பாதுகாப்பாக நிறுத்தி|நிறுத்திட்டேன்|सुरक्षित (खड़|पार्क)|ಸುರಕ್ಷಿತವಾಗಿ ನಿಲ್ಲಿಸ)",
    re.IGNORECASE,
)
_SAFE_PARKED_NEG_RE = re.compile(
    r"\b(not parked|still driving|moving|on the highway lane|cannot stop)\b",
    re.IGNORECASE,
)
_WAREHOUSE_RE = re.compile(
    r"\b([A-Za-z]+\s+(?:warehouse|depot|hub|cold storage|dock))\b",
    re.IGNORECASE,
)
_BREAKDOWN_TYPES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("engine_issue", ("engine", "overheat", "smoke", "இன்ஜின்", "इंजन", "ಎಂಜಿನ್")),
    ("tyre_puncture", ("tyre", "tire", "puncture", "flat", "டயர்", "टायर", "ಟೈರ್")),
    ("battery_electrical", ("battery", "alternator", "won't start", "starter")),
    ("brake_issue", ("brake", "air pressure", "பிரேக்", "ब्रेक")),
)


def extract_deterministic_entities(user_text: str, existing: dict[str, Any]) -> dict[str, Any]:
    """Merge verbatim IDs, locations, safety confirmation & delays without fabrication."""
    merged: dict[str, Any] = dict(existing)

    shp_match = _SHIPMENT_ID_RE.search(user_text)
    if shp_match and not merged.get("shipment_id"):
        merged["shipment_id"] = shp_match.group(1).upper()

    veh_match = _VEHICLE_ID_RE.search(user_text)
    if veh_match and not merged.get("vehicle_id"):
        merged["vehicle_id"] = re.sub(r"\s+", "-", veh_match.group(1).upper())

    dur_match = _DELAY_DURATION_RE.search(user_text)
    if dur_match and not merged.get("delay_duration"):
        merged["delay_duration"] = dur_match.group(1).strip()

    wh_match = _WAREHOUSE_RE.search(user_text)
    if wh_match and not merged.get("warehouse_name"):
        merged["warehouse_name"] = wh_match.group(1).strip()

    if not merged.get("location"):
        low = user_text.lower()
        for city in _KNOWN_LOCATIONS:
            if city.lower() in low:
                merged["location"] = city
                break

    if _SAFE_PARKED_NEG_RE.search(user_text):
        merged["safety_confirmed"] = False
    elif _SAFE_PARKED_POS_RE.search(user_text):
        merged["safety_confirmed"] = True

    if not merged.get("breakdown_type"):
        low = user_text.lower()
        for label, kws in _BREAKDOWN_TYPES:
            if any(k in low for k in kws):
                merged["breakdown_type"] = label
                break

    if not merged.get("incident_description") and len(user_text.strip()) >= 8:
        merged["incident_description"] = user_text.strip()[:300]

    return merged


def build_entity_extractor_node(
    *,
    memory_manager: UnifiedConversationMemoryManager | None = None,
) -> Callable[[AgentState], dict[str, Any]]:
    """Refine extracted entities deterministically & apply confirmed corrections cleanly."""

    def entity_extractor_node(state: AgentState) -> dict[str, Any]:
        user_text = str(state.get("user_input", ""))
        llm_entities = dict(state.get("extracted_entities") or {})
        enriched = extract_deterministic_entities(user_text, llm_entities)
        next_step = int(state.get("step_count", 0)) + 1

        # Explicitly preserve regex-verified IDs on user corrections (overwrite stale value!)
        if is_explicit_correction(user_text):
            fresh = extract_deterministic_entities(user_text, {})
            for key in ("vehicle_id", "shipment_id", "location", "delay_duration"):
                if key in fresh and fresh[key]:
                    enriched[key] = fresh[key]

        updates: dict[str, Any] = {
            "extracted_entities": enriched,
            "step_count": next_step,
        }
        if memory_manager is not None and memory_manager.config.enabled:
            session_id = str(state["session_id"])
            scope = state.get("trusted_scope", "internal")
            corrected_fields, _, _ = memory_manager.record_user_turn_entities(
                session_id=session_id,
                scope=scope,  # type: ignore[arg-type]
                user_text=user_text,
                validated_entities=enriched,
                turn_id=state.get("run_id"),
                language=str(state.get("trusted_response_language") or "en-IN"),
                intent=str(state.get("intent") or "UNKNOWN"),
            )
            if corrected_fields:
                # Sync corrected facts cleanly into collected_information & invalidate stale drafts
                merged_collected = dict(state.get("collected_information") or {})
                for field in corrected_fields:
                    orig_key = (
                        "incident_description"
                        if field == "breakdown_description"
                        else ("safety_confirmed" if field == "safety_confirmation" else field)
                    )
                    if orig_key in enriched:
                        merged_collected[orig_key] = enriched[orig_key]
                updates["collected_information"] = merged_collected
                updates["proposed_actions"] = []

        return updates

    return entity_extractor_node
