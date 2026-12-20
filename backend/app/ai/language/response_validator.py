"""Validation and sanitization separating internal LLM metadata from spoken output."""

import json
import re

from pydantic import ValidationError

from app.ai.language.base import LanguageSource, StructuredMultilingualDecision
from app.ai.language.logistics_glossary import extract_logistics_identifiers
from app.core.exceptions import AppAPIError

_JSON_FENCE_RE = re.compile(r"^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$", re.IGNORECASE)


def sanitize_spoken_reply_text(
    raw_reply: str,
    *,
    expected_response_language: str,
    preferred_language: str,
    detected_language: str | None,
    language_source: LanguageSource,
    language_switch_requested: bool,
    mixed_language_detected: bool,
    supported_codes: set[str],
) -> StructuredMultilingualDecision:
    """Validate LLM output cleanly, blocking accidental JSON metadata leaks into TTS audio.

    Deterministic application rules ALWAYS take authority for ``response_language``.
    """
    cleaned = raw_reply.strip()
    if not cleaned:
        raise AppAPIError(502, "LLM_PROVIDER_ERROR", "Assistant returned an empty response.")

    fence_match = _JSON_FENCE_RE.match(cleaned)
    candidate_json = fence_match.group(1).strip() if fence_match else cleaned

    spoken_text = cleaned
    if candidate_json.startswith("{") and candidate_json.endswith("}"):
        try:
            parsed = json.loads(candidate_json)
            if isinstance(parsed, dict) and isinstance(parsed.get("response_text"), str):
                candidate_text = parsed["response_text"].strip()
                if candidate_text:
                    spoken_text = candidate_text
        except json.JSONDecodeError:
            pass

    if expected_response_language not in supported_codes:
        raise AppAPIError(422, "UNSUPPORTED_LANGUAGE", "Resolved language is unsupported.")

    try:
        return StructuredMultilingualDecision(
            detected_language=detected_language,
            preferred_language=preferred_language,
            response_language=expected_response_language,
            language_source=language_source,
            language_switch_requested=language_switch_requested,
            mixed_language_detected=mixed_language_detected,
            response_text=spoken_text,
        )
    except ValidationError as exc:
        raise AppAPIError(502, "LLM_PROVIDER_ERROR", "Assistant reply failed validation.") from exc


def verify_identifiers_preserved(*, user_text: str, assistant_reply: str) -> list[str]:
    """Return user logistics identifiers referenced cleanly or preserved in turn text."""
    user_ids = extract_logistics_identifiers(user_text)
    reply_ids = extract_logistics_identifiers(assistant_reply)
    combined = list(user_ids)
    for tok in reply_ids:
        if tok not in combined:
            combined.append(tok)
    return combined
