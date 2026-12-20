"""Safe, deterministic speech-text normalizer preserving logistics identifiers and meaning."""

import re

from app.core.exceptions import InvalidTTSInputError, TextTooLongError

_MD_LINK_RE = re.compile(r"\[([^\]]+)\]\((https?://[^)]+)\)")
_URL_RE = re.compile(r"https?://\S+|www\.\S+")
_CODE_BLOCK_RE = re.compile(r"```[\s\S]*?```")
_INLINE_CODE_RE = re.compile(r"`([^`]+)`")
_MD_HEADING_RE = re.compile(r"(?m)^\s{0,3}#{1,6}\s+")
_MD_BULLET_RE = re.compile(r"(?m)^\s*(?:[-*+]|(?:\d+[.)]))\s+")
_MD_EMPHASIS_RE = re.compile(r"(\*\*|__|\*|~~)")
_ANGLE_TAG_RE = re.compile(r"</?[a-zA-Z][^>]{0,64}>")
_HTML_ENTITY_RE = re.compile(r"&(amp|lt|gt|quot|nbsp|#\d+);")

# Logistics identifier preservation token (matches SHP-4812, TN-38-AB-1234, KA01AB1234, etc.)
_LOGISTICS_ID_RE = re.compile(
    r"\b(?:[A-Z]{2,5}[-/]\d{2,6}(?:[-/][A-Z0-9]+)*|"
    r"[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4})\b"
)

_HIGHWAY_RE = re.compile(r"\bNH[-\s]?(\d{1,3}[A-Z]?)\b")
_KM_RE = re.compile(r"\b(\d+(?:\.\d+)?)\s?km\b", re.IGNORECASE)
_KG_RE = re.compile(r"\b(\d+(?:\.\d+)?)\s?kg\b", re.IGNORECASE)
_HRS_RE = re.compile(r"\b(\d+(?:\.\d+)?)\s?hrs?\b", re.IGNORECASE)
_MINS_RE = re.compile(r"\b(\d+)\s?mins?\b", re.IGNORECASE)
_ETA_RE = re.compile(r"\bETA\b")
_APPROX_RE = re.compile(r"\bapprox\.?(?=\s|$)", re.IGNORECASE)
_PERCENT_RE = re.compile(r"(\d+(?:\.\d+)?)\s?%")
_CELSIUS_RE = re.compile(r"(-?\d+(?:\.\d+)?)\s?°\s?C\b")

_SYMBOL_NOISE_RE = re.compile(r"[#*~^|<>{}\[\]\\]+")
_MULTI_PUNCT_RE = re.compile(r"([!?.,;:])\1+")
_WHITESPACE_RE = re.compile(r"\s+")


def normalize_text_for_speech(raw_text: str, *, max_length: int) -> str:
    """Convert AI/user text into natural speech-ready text without mutating logistics IDs.

    The original string passed in by callers remains untouched separately for transcript display.
    Treats input strictly as untrusted text without interpreting markup or executing scripts.
    """
    if "\x00" in raw_text:
        raise InvalidTTSInputError("Text contains unsupported control bytes.")

    trimmed = raw_text.strip()
    if not trimmed:
        raise InvalidTTSInputError("Text input cannot be empty.")

    if len(trimmed) > max_length:
        raise TextTooLongError(max_length)

    # Protect shipment IDs and vehicle registration plates before unit/punctuation normalization
    protected_tokens: list[str] = []

    def _stash_identifier(match: re.Match[str]) -> str:
        token = match.group(0)
        placeholder = f"\ue000FVID{len(protected_tokens)}\ue001"
        protected_tokens.append(token)
        return placeholder

    # Preserve Markdown link labels before stripping URLs
    text = _MD_LINK_RE.sub(r"\1", trimmed)
    text = _URL_RE.sub("link shared in transcript", text)
    text = _CODE_BLOCK_RE.sub(" ", text)
    text = _INLINE_CODE_RE.sub(r"\1", text)
    text = _ANGLE_TAG_RE.sub(" ", text)
    text = _HTML_ENTITY_RE.sub(" ", text)

    text = _LOGISTICS_ID_RE.sub(_stash_identifier, text)

    text = _MD_HEADING_RE.sub("", text)
    text = _MD_BULLET_RE.sub("", text)
    text = _MD_EMPHASIS_RE.sub("", text)

    # Safe logistics abbreviation expansion (avoid ambiguous changes in non-English scripts)
    text = _HIGHWAY_RE.sub(r"National Highway \1", text)
    text = _KM_RE.sub(r"\1 kilometers", text)
    text = _KG_RE.sub(r"\1 kilograms", text)
    text = _HRS_RE.sub(r"\1 hours", text)
    text = _MINS_RE.sub(r"\1 minutes", text)
    text = _ETA_RE.sub("estimated time of arrival", text)
    text = _APPROX_RE.sub("approximately", text)
    text = _CELSIUS_RE.sub(r"\1 degrees Celsius", text)
    text = _PERCENT_RE.sub(r"\1 percent", text)

    # Clean visual symbol clutter while preserving Unicode letters (Tamil/Hindi/Kannada) & digits
    text = _SYMBOL_NOISE_RE.sub(" ", text)
    text = text.replace("&", " and ")
    text = _MULTI_PUNCT_RE.sub(r"\1", text)

    # Restore exact logistics identifiers untouched
    for idx, original_token in enumerate(protected_tokens):
        text = text.replace(f"\ue000FVID{idx}\ue001", original_token)

    normalized = _WHITESPACE_RE.sub(" ", text).strip()
    if not normalized:
        raise InvalidTTSInputError("Text contains no speakable content after normalization.")

    if len(normalized) > max_length:
        # Never expand beyond hard upper cap after safe expansions
        return normalized[:max_length].rstrip()

    return normalized
