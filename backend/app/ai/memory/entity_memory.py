"""Structured entity memory supporting verbatim IDs & explicit user corrections."""

import re
import time
from typing import Any

from app.ai.memory.base import CRITICAL_IDENTIFIER_ENTITIES
from app.ai.memory.memory_validator import sanitize_untrusted_memory_text
from app.ai.memory.schemas import (
    EntityCorrectionRecord,
    MemoryEntityRecord,
    UnifiedSessionMemory,
)

_VEHICLE_ID_RE = re.compile(
    r"\b([A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4}|TRK[-_]?\d{2,6})\b",
    re.IGNORECASE,
)
_SHIPMENT_ID_RE = re.compile(r"\b((?:SHP|AWB|ORD)[-_]?\d{2,8})\b", re.IGNORECASE)
_TRIP_ID_RE = re.compile(r"\b(TRIP[-_]?\d{2,8})\b", re.IGNORECASE)
_INCIDENT_ID_RE = re.compile(r"\b(INC[-_]?\d{2,8})\b", re.IGNORECASE)
_CORRECTION_TRIGGER_RE = re.compile(
    r"\b(actually|sorry|correction|wrong\s+(?:number|id|truck|vehicle|shipment)|"
    r"correct\s+(?:number|id|vehicle|shipment)\s*(?:is)?|instead\s+of|change\s+to|make\s+it)\b|"
    r"(தவறு|சரியான\s*எண்|மாற்று|இல்லை\s*[A-Z]{2}|"
    r"गलत|सही\s*नंबर|बदलो|"
    r"ತಪ್ಪು|ಸರಿಯಾದ\s*ಸಂಖ್ಯೆ)",
    re.IGNORECASE,
)
_NEGATED_OLD_ID_RE = re.compile(
    r"\bnot\s+([A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4}|(?:SHP|TRIP|INC)[-_]?\d{2,8})",
    re.IGNORECASE,
)


def is_explicit_correction(user_text: str) -> bool:
    """Detect explicit user entity correction intent across English/Tamil/Hindi/Kannada."""
    return bool(_CORRECTION_TRIGGER_RE.search(user_text or ""))


def _invalidate_dependent_actions(session: UnifiedSessionMemory) -> None:
    """Clear stale unexecuted proposed actions when a key identifier is corrected."""
    session.working_memory.pending_proposed_actions = []
    if session.working_memory.active_workflow in session.workflow_snapshots:
        snap = session.workflow_snapshots[session.working_memory.active_workflow]
        snap.last_updated_epoch = int(time.time())


def extract_regex_logistics_entities(user_text: str) -> dict[str, Any]:
    """Deterministically capture critical identifiers verbatim without translation."""
    found: dict[str, Any] = {}
    negated = {
        re.sub(r"\s+", "-", m.group(1).upper()) for m in _NEGATED_OLD_ID_RE.finditer(user_text)
    }

    for match in _VEHICLE_ID_RE.finditer(user_text):
        norm = re.sub(r"\s+", "-", match.group(1).upper())
        if norm not in negated:
            found["vehicle_id"] = norm
            found["_orig_vehicle_id"] = match.group(1).strip()

    for match in _SHIPMENT_ID_RE.finditer(user_text):
        norm = match.group(1).upper()
        if norm not in negated:
            found["shipment_id"] = norm
            found["_orig_shipment_id"] = match.group(1).strip()

    for match in _TRIP_ID_RE.finditer(user_text):
        norm = match.group(1).upper()
        if norm not in negated:
            found["trip_id"] = norm
            found["_orig_trip_id"] = match.group(1).strip()

    for match in _INCIDENT_ID_RE.finditer(user_text):
        norm = match.group(1).upper()
        if norm not in negated:
            found["incident_id"] = norm
            found["_orig_incident_id"] = match.group(1).strip()

    return found


def upsert_entity(
    session: UnifiedSessionMemory,
    *,
    entity_type: str,
    value: Any,
    original_text: str,
    source_message_id: str | None,
    confirmed: bool,
    explicit_correction: bool = False,
    max_entities: int = 50,
) -> bool:
    """Insert or update an entity while protecting confirmed IDs & invalidating stale actions.

    Returns True when an existing entity value was corrected.
    """
    if value is None or value == "":
        return False
    cleaned_val = (
        sanitize_untrusted_memory_text(str(value), max_chars=200)
        if isinstance(value, str)
        else value
    )
    cleaned_orig = sanitize_untrusted_memory_text(original_text, max_chars=200)
    now_epoch = int(time.time())

    existing_confirmed = session.confirmed_entities.get(entity_type)

    # Guard: Never silently overwrite a confirmed critical identifier with unconfirmed inference
    if (
        existing_confirmed is not None
        and entity_type in CRITICAL_IDENTIFIER_ENTITIES
        and not confirmed
        and not explicit_correction
    ):
        if str(existing_confirmed.value) != str(cleaned_val):
            session.unconfirmed_entities[entity_type] = MemoryEntityRecord(
                entity_type=entity_type,
                value=cleaned_val,
                original_text=cleaned_orig,
                source_message_id=source_message_id,
                confirmation_status="unconfirmed",
                last_updated_epoch=now_epoch,
            )
        return False

    corrected = False
    if existing_confirmed is not None and str(existing_confirmed.value) != str(cleaned_val):
        if (
            not explicit_correction
            and entity_type in CRITICAL_IDENTIFIER_ENTITIES
            and not confirmed
        ):
            return False
        corrected = True
        session.corrections.append(
            EntityCorrectionRecord(
                entity_type=entity_type,
                previous_value=existing_confirmed.value,
                new_value=cleaned_val,
                reason="explicit_user_correction"
                if explicit_correction
                else "updated_confirmation",
                timestamp_epoch=now_epoch,
            )
        )
        session.corrections = session.corrections[-20:]
        if entity_type in CRITICAL_IDENTIFIER_ENTITIES:
            _invalidate_dependent_actions(session)

    target_status = "corrected" if corrected else ("confirmed" if confirmed else "unconfirmed")
    record = MemoryEntityRecord(
        entity_type=entity_type,
        value=cleaned_val,
        original_text=cleaned_orig,
        source_message_id=source_message_id,
        confirmation_status=target_status,
        last_updated_epoch=now_epoch,
    )

    if confirmed or explicit_correction:
        session.confirmed_entities[entity_type] = record
        session.unconfirmed_entities.pop(entity_type, None)
    else:
        session.unconfirmed_entities[entity_type] = record

    # Enforce strict entity cap per session
    while len(session.confirmed_entities) > max_entities:
        oldest_key = min(
            session.confirmed_entities,
            key=lambda k: session.confirmed_entities[k].last_updated_epoch,
        )
        del session.confirmed_entities[oldest_key]
    while len(session.unconfirmed_entities) > max_entities:
        oldest_key = min(
            session.unconfirmed_entities,
            key=lambda k: session.unconfirmed_entities[k].last_updated_epoch,
        )
        del session.unconfirmed_entities[oldest_key]

    session.memory_version += 1
    return corrected


def apply_turn_entities(
    session: UnifiedSessionMemory,
    *,
    user_text: str,
    validated_entities: dict[str, Any],
    source_message_id: str | None,
    max_entities: int = 50,
    unconfirmed_hints: dict[str, Any] | None = None,
) -> list[str]:
    """Apply confirmed user entities & corrections while storing guesses unconfirmed."""
    explicit_corr = is_explicit_correction(user_text)
    regex_found = extract_regex_logistics_entities(user_text)

    combined_confirmed = dict(validated_entities or {})
    for key in ("vehicle_id", "shipment_id", "trip_id", "incident_id"):
        if key in regex_found:
            combined_confirmed[key] = regex_found[key]

    corrected_fields: list[str] = []
    entity_aliases = {
        "incident_description": "breakdown_description",
        "safety_confirmed": "safety_confirmation",
    }

    for raw_key, val in combined_confirmed.items():
        if raw_key.startswith("_") or val is None or val == "":
            continue
        etype = entity_aliases.get(raw_key, raw_key)
        orig_text = regex_found.get(f"_orig_{raw_key}", str(val))
        was_corrected = upsert_entity(
            session,
            entity_type=etype,
            value=val,
            original_text=orig_text,
            source_message_id=source_message_id,
            confirmed=True,
            explicit_correction=explicit_corr,
            max_entities=max_entities,
        )
        if was_corrected:
            corrected_fields.append(etype)

    if unconfirmed_hints:
        for raw_key, val in unconfirmed_hints.items():
            etype = entity_aliases.get(raw_key, raw_key)
            upsert_entity(
                session,
                entity_type=etype,
                value=val,
                original_text=str(val),
                source_message_id=source_message_id,
                confirmed=False,
                explicit_correction=False,
                max_entities=max_entities,
            )

    return corrected_fields
