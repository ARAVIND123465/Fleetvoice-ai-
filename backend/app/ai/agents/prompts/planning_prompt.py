"""Action-planning prompt context builder for future extensible planning tasks."""

import json


def build_planning_context_summary(
    *,
    workflow: str,
    collected_information: dict,
    missing_information: list[str],
    proposed_actions: list[dict],
) -> str:
    """Summarize validated plan state cleanly without exposing private policy internals."""
    return (
        f"workflow={workflow}; "
        f"collected={json.dumps(collected_information, ensure_ascii=False)}; "
        f"missing={json.dumps(missing_information)}; "
        f"proposed_count={len(proposed_actions)}"
    )
