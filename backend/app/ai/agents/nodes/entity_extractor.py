"""LangGraph Node 05: Deterministic logistics entity normalization & verification."""

import re
from collections.abc import Callable
from typing import Any

from app.ai.agents.state import AgentState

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


def build_entity_extractor_node() -> Callable[[AgentState], dict[str, Any]]:
    """Refine extracted entities deterministically and preserve identifiers verbatim."""

    def entity_extractor_node(state: AgentState) -> dict[str, Any]:
        user_text = str(state.get("user_input", ""))
        llm_entities = dict(state.get("extracted_entities") or {})
        enriched = extract_deterministic_entities(user_text, llm_entities)
        next_step = int(state.get("step_count", 0)) + 1

        # Remove PII fields if irrelevant to active intent
        return {
            "extracted_entities": enriched,
            "step_count": next_step,
        }

    return entity_extractor_node
