"""Configurable multilingual logistics terminology dictionary and identifier protector."""

import re
from dataclasses import dataclass

from app.core.exceptions import UnsupportedLanguageError


@dataclass(frozen=True)
class GlossaryEntry:
    """Logistics concept mapped to EN/TA/HI/KN terms and common spoken loanwords."""

    key: str
    english: str
    tamil: str
    hindi: str
    kannada: str
    spoken_loanwords: tuple[str, ...] = ()


DEFAULT_LOGISTICS_GLOSSARY: tuple[GlossaryEntry, ...] = (
    GlossaryEntry(
        key="shipment",
        english="shipment",
        tamil="சரக்கு",
        hindi="शिपमेंट",
        kannada="ಸಾಗಣೆ",
        spoken_loanwords=("shipment", "load", "cargo"),
    ),
    GlossaryEntry(
        key="delivery",
        english="delivery",
        tamil="விநியோகம்",
        hindi="डिलीवरी",
        kannada="ಡೆಲಿವರಿ",
        spoken_loanwords=("delivery",),
    ),
    GlossaryEntry(
        key="driver",
        english="driver",
        tamil="ஓட்டுநர்",
        hindi="ड्राइवर",
        kannada="ಚಾಲಕ",
        spoken_loanwords=("driver",),
    ),
    GlossaryEntry(
        key="warehouse",
        english="warehouse",
        tamil="கிடங்கு",
        hindi="गोदाम",
        kannada="ಗೋದಾಮು",
        spoken_loanwords=("warehouse", "depot", "godown"),
    ),
    GlossaryEntry(
        key="vehicle_breakdown",
        english="vehicle breakdown",
        tamil="வாகனப் பழுது",
        hindi="वाहन खराबी",
        kannada="ವಾಹನ ಕೆಟ್ಟುನಿಂತಿದೆ",
        spoken_loanwords=("breakdown", "puncture", "engine issue", "stopped"),
    ),
    GlossaryEntry(
        key="eta",
        english="estimated arrival time",
        tamil="வந்து சேரும் நேரம்",
        hindi="पहुंचने का अनुमानित समय",
        kannada="ತಲುಪುವ ಅಂದಾಜು ಸಮಯ",
        spoken_loanwords=("eta", "timing", "late"),
    ),
    GlossaryEntry(
        key="dispatch",
        english="dispatch",
        tamil="அனுப்புதல்",
        hindi="डिस्पैच",
        kannada="ರವಾನೆ",
        spoken_loanwords=("dispatch", "dispatched"),
    ),
    GlossaryEntry(
        key="freight_booking",
        english="freight booking",
        tamil="சரக்கு முன்பதிவு",
        hindi="माल बुकिंग",
        kannada="ಸರಕು ಬುಕಿಂಗ್",
        spoken_loanwords=("booking", "freight"),
    ),
    GlossaryEntry(
        key="cargo_damage",
        english="cargo damage",
        tamil="சரக்கு சேதம்",
        hindi="सामान क्षति",
        kannada="ಸರಕು ಹಾನಿ",
        spoken_loanwords=("damage", "damaged"),
    ),
    GlossaryEntry(
        key="loading",
        english="loading",
        tamil="ஏற்றுதல்",
        hindi="लोडिंग",
        kannada="ಲೋಡಿಂಗ್",
        spoken_loanwords=("loading", "dock"),
    ),
    GlossaryEntry(
        key="unloading",
        english="unloading",
        tamil="இறக்குதல்",
        hindi="अनलोडिंग",
        kannada="ಅನ್‌ಲೋಡಿಂಗ್",
        spoken_loanwords=("unloading",),
    ),
    GlossaryEntry(
        key="replacement_vehicle",
        english="replacement vehicle",
        tamil="மாற்று வாகனம்",
        hindi="वैकल्पिक वाहन",
        kannada="ಪರ್ಯಾಯ ವಾಹನ",
        spoken_loanwords=("replacement truck", "backup vehicle"),
    ),
    GlossaryEntry(
        key="route_deviation",
        english="route deviation",
        tamil="பாதை மாற்றம்",
        hindi="रूट विचलन",
        kannada="ಮಾರ್ಗ ಬದಲಾವಣೆ",
        spoken_loanwords=("reroute", "route change", "diversion"),
    ),
    GlossaryEntry(
        key="incident",
        english="incident",
        tamil="சம்பவம்",
        hindi="घटना",
        kannada="ಘಟನೆ",
        spoken_loanwords=("incident", "issue", "delay"),
    ),
    GlossaryEntry(
        key="fleet_management",
        english="fleet management",
        tamil="வாகனப் பிரிவு மேலாண்மை",
        hindi="फ्लीट प्रबंधन",
        kannada="ಫ್ಲೀಟ್ ನಿರ್ವಹಣೆ",
        spoken_loanwords=("fleet", "truck", "vehicle"),
    ),
)

INDIAN_LOGISTICS_CITIES: dict[str, tuple[str, ...]] = {
    "Bengaluru": ("Bengaluru", "Bangalore", "பெங்களூரு", "बेंगलुरु", "ಬೆಂಗಳೂರು"),
    "Chennai": ("Chennai", "சென்னை", "चेन्नई", "ಚೆನ್ನೈ"),
    "Salem": ("Salem", "சேலம்", "सेलम", "ಸೇಲಂ"),
    "Coimbatore": ("Coimbatore", "கோயம்புத்தூர்", "कोयंबटूर", "ಕೊಯಮತ್ತೂರು"),
    "Madurai": ("Madurai", "மதுரை", "मदुरै", "ಮದುರೈ"),
    "Hosur": ("Hosur", "ஓசூர்", "होसूर", "ಹೊಸೂರು"),
    "Hyderabad": ("Hyderabad", "ஹைதராபாத்", "हैदराबाद", "ಹೈದರಾಬಾದ್"),
}

COMMON_ENGLISH_LOANWORDS: frozenset[str] = frozenset(
    {
        "truck",
        "vehicle",
        "shipment",
        "delivery",
        "warehouse",
        "depot",
        "dispatch",
        "dispatched",
        "breakdown",
        "delay",
        "delayed",
        "late",
        "eta",
        "loading",
        "unloading",
        "booking",
        "freight",
        "cargo",
        "damage",
        "incident",
        "fleet",
        "driver",
        "highway",
        "ok",
        "okay",
        "yes",
        "no",
        "please",
        "sir",
        "madam",
        "check-in",
        "checkin",
        *(city.lower() for city in INDIAN_LOGISTICS_CITIES),
    }
)

# Exact preservation pattern: SHP-4812, INC-1024, TN 38 AB 1234, KA01AB1234, etc.
LOGISTICS_IDENTIFIER_RE = re.compile(
    r"\b(?:[A-Z]{2,5}[-/]\d{2,6}(?:[-/][A-Z0-9]+)*|"
    r"[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{3,4})\b"
)

# Incomplete/truncated candidates missing full reference digits or series letters
PARTIAL_IDENTIFIER_RE = re.compile(
    r"\b(?:SHP|INC|ORD|TRK)[-\s]?\d{1,2}\b|\b(?:TN|KA|MH|AP|TS|KL)[-\s]?\d{1,2}\b",
    re.IGNORECASE,
)


def extract_logistics_identifiers(text: str) -> list[str]:
    """Return exact unique vehicle plates and shipment/incident IDs found in text."""
    seen: list[str] = []
    for match in LOGISTICS_IDENTIFIER_RE.finditer(text):
        token = re.sub(r"\s+", " ", match.group(0).strip())
        if token not in seen:
            seen.append(token)
    return seen


def find_uncertain_identifiers(text: str) -> list[str]:
    """Identify incomplete ID fragments that require explicit verbal confirmation."""
    full_tokens = {tok.upper() for tok in extract_logistics_identifiers(text)}
    uncertain: list[str] = []
    for match in PARTIAL_IDENTIFIER_RE.finditer(text):
        candidate = match.group(0).strip()
        upper_candidate = candidate.upper()
        if any(upper_candidate in full and upper_candidate != full for full in full_tokens):
            continue
        if upper_candidate not in full_tokens and candidate not in uncertain:
            uncertain.append(candidate)
    return uncertain


def detect_known_cities(text: str) -> list[str]:
    """Return canonical Indian logistics city names mentioned across scripts."""
    lowered = text.lower()
    matched: list[str] = []
    for canonical, aliases in INDIAN_LOGISTICS_CITIES.items():
        if any(alias.lower() in lowered or alias in text for alias in aliases):
            matched.append(canonical)
    return matched


def build_glossary_prompt_hint(language_bcp47: str) -> str:
    """Format concise domain terminology and city preservation guidance for Gemini."""
    col = {
        "en-IN": lambda e: e.english,
        "ta-IN": lambda e: e.tamil,
        "hi-IN": lambda e: e.hindi,
        "kn-IN": lambda e: e.kannada,
    }.get(language_bcp47)
    if col is None:
        raise UnsupportedLanguageError(language_bcp47)

    pairs = [f"{entry.english} ({col(entry)})" for entry in DEFAULT_LOGISTICS_GLOSSARY[:8]]
    cities = ", ".join(INDIAN_LOGISTICS_CITIES.keys())
    return (
        "Regional logistics context:\n"
        f"- Key concepts: {', '.join(pairs)}.\n"
        f"- Recognised logistics cities: {cities}.\n"
        "- Preserve shipment IDs (for example SHP-4812, INC-1024) and vehicle plates "
        "(for example TN 38 AB 1234) verbatim without translating or altering characters.\n"
        "- Keep natural English logistics terms (such as truck, shipment, warehouse, ETA, "
        "dispatch) when speakers use mixed Indian phrasing."
    )
