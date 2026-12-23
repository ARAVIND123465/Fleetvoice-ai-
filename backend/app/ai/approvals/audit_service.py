"""Bounded, sanitized in-memory approval audit service.

IMPORTANT LIMITATION:
In-memory audit events are temporary for development and testing only.
They are lost on server restart and are NOT production-grade immutable audit storage.
Private model reasoning, prompts, and credentials are never recorded.
"""

import secrets
import threading
from collections import deque
from datetime import UTC, datetime

from app.ai.approvals.schemas import ApprovalAuditEvent


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


class ApprovalAuditService:
    """Thread-safe bounded audit trail for approval lifecycle and escalation events."""

    def __init__(self, *, enabled: bool = True, max_events: int = 1000) -> None:
        self._enabled = enabled
        self._events: deque[ApprovalAuditEvent] = deque(maxlen=max_events)
        self._lock = threading.Lock()

    def record(
        self,
        *,
        event_type: str,
        actor_reference: str,
        summary: str,
        correlation_id: str,
        approval_id: str | None = None,
        action_id: str | None = None,
        previous_status: str | None = None,
        updated_status: str | None = None,
    ) -> ApprovalAuditEvent | None:
        """Append a sanitized event to the bounded temporary audit log."""
        if not self._enabled:
            return None
        event = ApprovalAuditEvent(
            event_id=f"aud_{secrets.token_hex(6)}",
            event_type=event_type,
            actor_reference=actor_reference,
            timestamp=_utc_now_iso(),
            approval_id=approval_id,
            action_id=action_id,
            previous_status=previous_status,
            updated_status=updated_status,
            correlation_id=correlation_id,
            summary=summary[:400],
            simulation=True,
        )
        with self._lock:
            self._events.append(event)
        return event

    def list_for_approval(self, approval_id: str) -> list[ApprovalAuditEvent]:
        with self._lock:
            return [e for e in self._events if e.approval_id == approval_id]

    def list_all(self, *, limit: int = 200) -> list[ApprovalAuditEvent]:
        with self._lock:
            return list(self._events)[-limit:]

    @property
    def count(self) -> int:
        with self._lock:
            return len(self._events)
