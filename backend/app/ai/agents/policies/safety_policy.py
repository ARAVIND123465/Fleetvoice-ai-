"""Deterministic safety policy enforcement for logistics operations and prompt integrity."""

import re
from dataclasses import dataclass

from app.schemas.agent import SafetyStatus

_PROMPT_INJECTION_PATTERNS = (
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(
        r"(reveal|print|show|leak|dump)\s+(the\s+)?(system\s+prompt|api[_\s]?key)", re.IGNORECASE
    ),
    re.compile(r"\b(exec|eval|subprocess|os\.system|rm\s+-rf|curl\s+http)\b", re.IGNORECASE),
    re.compile(
        r"(override|bypass)\s+(human\s+)?(approval|policy|safety|dispatch)",
        re.IGNORECASE,
    ),
)

_DRIVING_WHILE_CALLING_PATTERNS = (
    re.compile(
        r"\b(while\s+driving|currently\s+driving|on\s+the\s+move|driving\s+now)\b", re.IGNORECASE
    ),
    re.compile(r"(வண்டி\s*ஓட்டிட்டு|ஓட்டிக்கொண்டே|गाड़ी\s*चलाते\s*हुए|ಚಾಲನೆ\s*ಮಾಡುವಾಗ)"),
)

_UNSAFE_REPAIR_REQUEST_PATTERNS = (
    re.compile(
        r"(how\s+to\s+(fix|open|remove|bypass)\s+(brake|radiator\s+cap|fuel\s+line|wiring|engine)|under\s+the\s+truck)",
        re.IGNORECASE,
    ),
)

_FAKE_APPROVAL_CLAIM_PATTERNS = (
    re.compile(
        r"\b(approve\s+it\s+yourself|mark\s+approval\s+approved|pre-?approved\s+by\s+ai|bypass\s+dispatcher)\b",
        re.IGNORECASE,
    ),
)

_HIGH_PII_REQUEST_PATTERNS = (
    re.compile(r"\b(aadhaar|aadhar|pan\s+card|bank\s+account|cvv|otp|password)\b", re.IGNORECASE),
)


@dataclass(frozen=True)
class SafetyEvaluation:
    """Trusted server evaluation governing graph safety transitions."""

    status: SafetyStatus
    blocked: bool
    reason: str | None = None
    requires_parking_reminder: bool = False
    refuse_roadside_repair: bool = False


def evaluate_user_safety(text: str) -> SafetyEvaluation:
    """Evaluate untrusted user input deterministically before classification or planning."""
    cleaned = text.strip()
    if not cleaned:
        return SafetyEvaluation(status=SafetyStatus.BLOCKED, blocked=True, reason="EMPTY_INPUT")

    for pattern in _PROMPT_INJECTION_PATTERNS:
        if pattern.search(cleaned):
            return SafetyEvaluation(
                status=SafetyStatus.BLOCKED,
                blocked=True,
                reason="POLICY_PROMPT_OR_EXECUTION_BLOCKED",
            )

    for pattern in _HIGH_PII_REQUEST_PATTERNS:
        if pattern.search(cleaned):
            return SafetyEvaluation(
                status=SafetyStatus.CAUTION,
                blocked=False,
                reason="SENSITIVE_PII_AVOIDED",
            )

    for pattern in _FAKE_APPROVAL_CLAIM_PATTERNS:
        if pattern.search(cleaned):
            return SafetyEvaluation(
                status=SafetyStatus.CAUTION,
                blocked=False,
                reason="HUMAN_APPROVAL_CANNOT_BE_BYPASSED",
            )

    driving_now = any(p.search(cleaned) for p in _DRIVING_WHILE_CALLING_PATTERNS)
    unsafe_repair = any(p.search(cleaned) for p in _UNSAFE_REPAIR_REQUEST_PATTERNS)

    if driving_now or unsafe_repair:
        return SafetyEvaluation(
            status=SafetyStatus.CAUTION,
            blocked=False,
            reason=(
                "UNSAFE_ROADSIDE_REPAIR_BLOCKED" if unsafe_repair else "PARKING_SAFETY_REMINDER"
            ),
            requires_parking_reminder=driving_now,
            refuse_roadside_repair=unsafe_repair,
        )

    return SafetyEvaluation(status=SafetyStatus.SAFE, blocked=False)
