"""Workflow switching, isolation & explicit resumption coordinator."""

import re
import time
from typing import Any

from app.ai.memory.schemas import UnifiedSessionMemory, WorkflowMemorySnapshot

_RESUME_PATTERN = re.compile(
    r"\b(resume|go\s+back\s+to|return\s+to|back\s+to|continue\s+(?:the\s+)?(?:previous|earlier))\b|"
    r"(மீண்டும்|முந்தைய|वापस|पिछले|ಹಿಂದಿನ)",
    re.IGNORECASE,
)


def is_explicit_workflow_resume(user_text: str) -> str | None:
    """Detect whether the caller explicitly asks to resume a paused workflow."""
    text = user_text or ""
    if not _RESUME_PATTERN.search(text):
        return None
    low = text.lower()
    if any(k in low for k in ("breakdown", "truck", "recovery", "பழுது", "खराब")):
        return "breakdown"
    if any(k in low for k in ("shipment", "track", "shp-")):
        return "shipment_tracking"
    if any(k in low for k in ("delay", "late", "eta")):
        return "delivery_delay"
    if any(k in low for k in ("warehouse", "depot", "dock")):
        return "warehouse_waiting"
    if any(k in low for k in ("check-in", "checkin")):
        return "driver_checkin"
    return "__last__"


def handle_workflow_transition(
    session: UnifiedSessionMemory,
    *,
    next_intent: str,
    next_workflow: str,
    user_text: str,
) -> tuple[bool, dict[str, Any] | None]:
    """Manage safe transitions between unrelated logistics workflows.

    Returns (switched: bool, restored_collected_info: dict | None).
    - Archives the prior workflow in `workflow_snapshots` before clearing active stale actions.
    - Prevents mixing unrelated vehicle breakdowns with separate shipment inquiries.
    - Restores a prior snapshot ONLY when user explicitly asks to resume it.
    """
    prev_workflow = session.working_memory.active_workflow
    now_epoch = int(time.time())

    # 1. Explicit request to resume an earlier workflow paused in session state
    resume_target = is_explicit_workflow_resume(user_text)
    if resume_target and session.workflow_snapshots:
        target_name = (
            next(reversed(session.workflow_snapshots))
            if resume_target == "__last__"
            else resume_target
        )
        if target_name in session.workflow_snapshots:
            snap = session.workflow_snapshots[target_name]
            session.working_memory.active_workflow = snap.workflow_name
            session.working_memory.active_intent = snap.intent
            session.working_memory.current_objective = snap.objective
            session.working_memory.workflow_status = snap.status
            session.working_memory.missing_information = list(snap.missing_information)
            session.working_memory.pending_proposed_actions = []
            return True, dict(snap.collected_information)

    if not prev_workflow or prev_workflow == next_workflow or prev_workflow == "general_assistant":
        return False, None

    # 2. Save outgoing workflow cleanly before switching objective
    outgoing_collected: dict[str, Any] = {}
    for k, ent in session.confirmed_entities.items():
        if k in ("vehicle_id", "shipment_id", "location", "delay_duration", "safety_confirmation"):
            outgoing_collected[k] = ent.value

    session.workflow_snapshots[prev_workflow] = WorkflowMemorySnapshot(
        workflow_name=prev_workflow,
        intent=session.working_memory.active_intent or next_intent,
        objective=session.working_memory.current_objective,
        status=session.working_memory.workflow_status,
        collected_information=outgoing_collected,
        missing_information=list(session.working_memory.missing_information),
        last_updated_epoch=now_epoch,
    )
    while len(session.workflow_snapshots) > 5:
        oldest = next(iter(session.workflow_snapshots))
        del session.workflow_snapshots[oldest]

    # Clear active working memory & stale actions so prior workflow doesn't leak into new inquiry
    session.working_memory.active_workflow = next_workflow
    session.working_memory.active_intent = next_intent
    session.working_memory.missing_information = []
    session.working_memory.pending_proposed_actions = []
    if prev_workflow == "breakdown" and next_workflow == "shipment_tracking":
        # Avoid mixing breakdown vehicle/safety info with unrelated shipment tracking query
        session.confirmed_entities.pop("shipment_id", None)

    return True, {}
