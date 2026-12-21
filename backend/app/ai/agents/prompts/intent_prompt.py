"""Structured intent classification and entity extraction prompt builder."""

import json


def build_intent_extraction_prompt(
    *,
    response_language_bcp47: str,
    known_entities: dict,
    recent_history_summary: str,
) -> str:
    """Build strict JSON schema instruction for Gemini intent & entity extraction."""
    known_json = json.dumps(known_entities, ensure_ascii=False) if known_entities else "{}"
    history_block = recent_history_summary.strip() or "(none)"

    return f"""Analyze the user's message (English, Tamil, Hindi, Kannada, or mixed-language).
Return ONLY valid JSON matching this schema, with no markdown fences or extra text:
{{
  "intent": one of [
    "VEHICLE_BREAKDOWN",
    "SHIPMENT_TRACKING",
    "DELIVERY_DELAY",
    "WAREHOUSE_WAITING",
    "DRIVER_CHECK_IN",
    "GENERAL_LOGISTICS_QUERY",
    "LANGUAGE_CHANGE",
    "HUMAN_SUPPORT_REQUEST",
    "UNKNOWN"
  ],
  "entities": {{
    "shipment_id": string or null,
    "vehicle_id": string or null,
    "driver_name": string or null,
    "location": string or null,
    "warehouse_name": string or null,
    "destination": string or null,
    "delay_duration": string or null,
    "incident_description": string or null,
    "breakdown_type": string or null,
    "safety_confirmed": boolean or null
  }}
}}

Rules:
- Use "UNKNOWN" if intent cannot be reliably determined.
- Do NOT invent confidence scores or add extra keys.
- Preserve original shipment/vehicle identifiers verbatim (e.g., KA-01-FV-4821, SHP-4812).
- Never fabricate missing values; keep unknown entity fields null.
- Only include driver_name if explicitly stated and operationally relevant.
- Active language context: {response_language_bcp47}
- Previously known entities in this session: {known_json}
- Prior conversation summary: {history_block}"""
