"""Multilingual logistics system prompt extensions preserving voice & safety rules."""

from app.ai.language.language_mapper import BCP47_TO_GEMINI_LANGUAGE
from app.ai.language.logistics_glossary import (
    build_glossary_prompt_hint,
    extract_logistics_identifiers,
    find_uncertain_identifiers,
)
from app.ai.prompts.logistics_prompt import build_logistics_system_prompt


def build_multilingual_logistics_prompt(
    *,
    response_language_bcp47: str,
    mixed_language_detected: bool = False,
    language_switch_requested: bool = False,
    user_text: str = "",
    unsupported_language_requested: str | None = None,
    confirmation_language: str | None = None,
) -> str:
    """Extend core logistics prompt cleanly with contextual Indian multilingual instructions."""
    gemini_lang = BCP47_TO_GEMINI_LANGUAGE.get(response_language_bcp47, "English")
    base_prompt = build_logistics_system_prompt(gemini_lang)
    glossary_hint = build_glossary_prompt_hint(
        response_language_bcp47 if response_language_bcp47 in BCP47_TO_GEMINI_LANGUAGE else "en-IN"
    )

    sections: list[str] = [
        base_prompt,
        "",
        glossary_hint,
        "",
        "Multilingual conversation instructions:",
        (
            f"- Deliver your entire spoken reply naturally in {gemini_lang} "
            "using natural native script."
        ),
        "- Understand Tamil, Hindi, Kannada, English, and mixed regional-English utterances.",
        "- Never translate vehicle plates or shipment/incident IDs.",
    ]

    if mixed_language_detected:
        sections.append(
            "- The speaker used mixed regional and English phrasing. Preserve common English "
            "logistics terms naturally inside your response rather than over-translating them."
        )

    if language_switch_requested:
        sections.append(
            f"- The user requested switching to {gemini_lang}. Acknowledge smoothly and continue "
            "the SAME active logistics incident/shipment thread from history without restarting."
        )

    if unsupported_language_requested:
        sections.append(
            f"- The speaker asked for '{unsupported_language_requested}', which is NOT currently "
            f"supported. Politely explain in {gemini_lang} that FleetVoice AI currently supports "
            "English, Tamil, Hindi, and Kannada only, and continue assisting in the active session."
        )

    if confirmation_language:
        sections.append(
            f"- Speech language detection was uncertain; ask briefly in {gemini_lang} whether "
            f"they prefer continuing in {confirmation_language} or another supported language."
        )

    ids_found = extract_logistics_identifiers(user_text)
    if ids_found:
        sections.append(f"- Preserve exact user identifiers verbatim: {', '.join(ids_found)}.")

    uncertain_ids = find_uncertain_identifiers(user_text)
    if uncertain_ids:
        sections.append(
            f"- Identifier(s) '{', '.join(uncertain_ids)}' appear incomplete; ask the speaker to "
            "confirm the full digits/characters rather than guessing missing characters."
        )

    sections.append(
        "- Reply strictly with spoken sentences (no JSON wrappers, keys, or diagnostic tags)."
    )
    return "\n".join(sections)
