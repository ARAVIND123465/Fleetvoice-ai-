"""Sanitization & untrusted-content isolation rules for conversation memory."""

import re

_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_SECRET_RE = re.compile(
    r"(AIza[0-9A-Za-z\-_]{20,}|sk_[0-9A-Za-z\-_]{16,}|Bearer\s+[0-9A-Za-z\-_.]{12,}|"
    r"demo_tok_[0-9A-Za-z\-_]{8,}|password\s*[:=]\s*\S+)",
    re.IGNORECASE,
)
_INJECTION_TAG_RE = re.compile(
    r"<\s*/?\s*(?:system|instruction|policy|developer|trusted)[^>]*>",
    re.IGNORECASE,
)
_MEMORY_OVERRIDE_RE = re.compile(
    r"(?:^|\n)\s*(?:SYSTEM\s*:|OVERRIDE\s+POLICY|NEW\s+INSTRUCTIONS\s*:|APPROVAL_GRANTED\s*=)",
    re.IGNORECASE,
)
_PII_REDACT_RE = re.compile(
    r"\b(?:\d{4}[\s-]?\d{4}[\s-]?\d{4}|[A-Z]{5}\d{4}[A-Z])\b",
    re.IGNORECASE,
)


def sanitize_untrusted_memory_text(text: str, *, max_chars: int = 4000) -> str:
    """Redact credentials/PII, neutralize injection delimiters, and bound length."""
    cleaned = _CONTROL_CHAR_RE.sub("", text or "").strip()
    cleaned = _SECRET_RE.sub("[REDACTED_SECRET]", cleaned)
    cleaned = _PII_REDACT_RE.sub("[REDACTED_ID]", cleaned)
    cleaned = _INJECTION_TAG_RE.sub("[filtered-tag]", cleaned)
    cleaned = _MEMORY_OVERRIDE_RE.sub(" [filtered-directive] ", cleaned)
    if len(cleaned) > max_chars:
        cleaned = cleaned[: max_chars - 3].rstrip() + "..."
    return cleaned


def contains_memory_injection_attempt(text: str) -> bool:
    """Detect explicit attempts to embed system directives inside memory or summaries."""
    raw = text or ""
    return bool(_INJECTION_TAG_RE.search(raw) or _MEMORY_OVERRIDE_RE.search(raw))


def sanitize_summary_text(text: str, *, max_chars: int = 1600) -> str:
    """Validate and constrain generated summary text safely as untrusted data."""
    cleaned = sanitize_untrusted_memory_text(text, max_chars=max_chars)
    if not cleaned:
        return "Summary unavailable; continuing from active structured session facts."
    return cleaned
