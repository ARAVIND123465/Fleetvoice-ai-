"""Indian code-switching analysis, borrowed loanword protection, and STT hint routing."""

import re
from dataclasses import dataclass

from app.ai.language.logistics_glossary import COMMON_ENGLISH_LOANWORDS

_SCRIPT_RANGES: dict[str, tuple[int, int]] = {
    "ta-IN": (0x0B80, 0x0BFF),
    "hi-IN": (0x0900, 0x097F),
    "kn-IN": (0x0C80, 0x0CFF),
}
_LATIN_WORD_RE = re.compile(r"[A-Za-z][A-Za-z0-9'-]*")


@dataclass(frozen=True)
class CodeSwitchAnalysis:
    """Result of deterministic zero-cost Unicode and logistics loanword inspection."""

    dominant_language: str | None
    mixed_language_detected: bool
    script_counts: dict[str, int]
    latin_tokens: tuple[str, ...]
    non_loanword_latin_tokens: tuple[str, ...]
    secondary_languages: tuple[str, ...]


def _classify_char_script(ch: str) -> str | None:
    cp = ord(ch)
    for lang, (lo, hi) in _SCRIPT_RANGES.items():
        if lo <= cp <= hi:
            return lang
    if ("A" <= ch <= "Z") or ("a" <= ch <= "z"):
        return "en-IN"
    return None


def analyze_code_switching(text: str) -> CodeSwitchAnalysis:
    """Identify script composition and Indian English-regional code-switching cleanly.

    Protects regional speakers from unwanted language flips when a single English
    logistics term (for example 'truck', 'breakdown', 'warehouse', 'late', 'SHP-4812')
    appears inside a Tamil, Hindi, or Kannada sentence.
    """
    counts: dict[str, int] = {"ta-IN": 0, "hi-IN": 0, "kn-IN": 0, "en-IN": 0}
    for ch in text:
        script = _classify_char_script(ch)
        if script is not None:
            counts[script] += 1

    latin_tokens = tuple(_LATIN_WORD_RE.findall(text))
    non_loanword = tuple(
        tok
        for tok in latin_tokens
        if tok.lower() not in COMMON_ENGLISH_LOANWORDS and not any(c.isdigit() for c in tok)
    )

    indic_langs = ("ta-IN", "hi-IN", "kn-IN")
    best_indic = max(indic_langs, key=lambda code: counts[code])
    best_indic_count = counts[best_indic]
    english_count = counts["en-IN"]

    if best_indic_count == 0 and english_count == 0:
        return CodeSwitchAnalysis(
            dominant_language=None,
            mixed_language_detected=False,
            script_counts=counts,
            latin_tokens=latin_tokens,
            non_loanword_latin_tokens=non_loanword,
            secondary_languages=(),
        )

    if best_indic_count > 0:
        # Regional Indic script present alongside Latin tokens -> code-switched utterance
        if english_count > 0:
            # Dominant stays the regional script unless English clearly dominates by non-loanwords
            if english_count > best_indic_count * 3 and len(non_loanword) >= 4:
                return CodeSwitchAnalysis(
                    dominant_language="en-IN",
                    mixed_language_detected=True,
                    script_counts=counts,
                    latin_tokens=latin_tokens,
                    non_loanword_latin_tokens=non_loanword,
                    secondary_languages=(best_indic,),
                )
            return CodeSwitchAnalysis(
                dominant_language=best_indic,
                mixed_language_detected=True,
                script_counts=counts,
                latin_tokens=latin_tokens,
                non_loanword_latin_tokens=non_loanword,
                secondary_languages=("en-IN",),
            )
        return CodeSwitchAnalysis(
            dominant_language=best_indic,
            mixed_language_detected=False,
            script_counts=counts,
            latin_tokens=latin_tokens,
            non_loanword_latin_tokens=non_loanword,
            secondary_languages=(),
        )

    # Latin-only input (English or romanized Indian logistics query)
    return CodeSwitchAnalysis(
        dominant_language="en-IN",
        mixed_language_detected=False,
        script_counts=counts,
        latin_tokens=latin_tokens,
        non_loanword_latin_tokens=non_loanword,
        secondary_languages=(),
    )


def resolve_stt_code_switch_params(
    *,
    stt_model: str,
    code_switching_enabled: bool,
    realtime_multilingual_mode: bool,
    is_realtime: bool,
    selected_mode: str,
    primary_iso_code: str | None,
) -> tuple[bool, list[str] | None]:
    """Return safe (enable_multilang_mode, secondary_languages) strictly permitted by model.

    Never emits ``multilang_mode`` for non-``scribe_v3_live`` models or
    ``secondary_language_codes`` for models outside ``scribe_v3`` / ``scribe_v3_live``.
    """
    if not code_switching_enabled:
        return False, None

    normalized_model = stt_model.strip()
    if is_realtime:
        if normalized_model != "scribe_v3_live":
            return False, None
        multilang = bool(realtime_multilingual_mode)
        if selected_mode == "manual" and primary_iso_code and primary_iso_code != "en":
            return multilang, ["en"]
        if multilang:
            return True, None
        return False, None

    # Batch ElevenLabs STT
    if normalized_model != "scribe_v3":
        return False, None

    if selected_mode == "manual" and primary_iso_code and primary_iso_code != "eng":
        return False, ["eng"]
    if selected_mode == "auto":
        return False, ["eng", "tam", "hin", "kan"]
    return False, None
