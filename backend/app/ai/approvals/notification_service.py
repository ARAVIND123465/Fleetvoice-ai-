"""Bounded in-memory simulated notification service for approval & escalation events."""

import secrets
import threading
from collections import deque
from datetime import UTC, datetime

from app.ai.approvals.schemas import ApprovalNotification, ApprovalPriority


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


class ApprovalNotificationService:
    """Stores internal simulated notifications (zero real email, SMS, or WhatsApp calls)."""

    def __init__(self, *, max_notifications: int = 500) -> None:
        self._items: deque[ApprovalNotification] = deque(maxlen=max_notifications)
        self._lock = threading.Lock()

    def notify(
        self,
        *,
        event_type: str,
        title: str,
        message: str,
        approval_id: str | None = None,
        escalation_id: str | None = None,
        priority: ApprovalPriority = ApprovalPriority.MEDIUM,
    ) -> ApprovalNotification:
        item = ApprovalNotification(
            notification_id=f"ntf_{secrets.token_hex(6)}",
            event_type=event_type,
            approval_id=approval_id,
            escalation_id=escalation_id,
            title=title[:120],
            message=message[:400],
            priority=priority,
            created_at=_utc_now_iso(),
            read=False,
            simulation=True,
        )
        with self._lock:
            self._items.append(item)
        return item

    def list_for_approval(self, approval_id: str) -> list[ApprovalNotification]:
        with self._lock:
            return [n for n in self._items if n.approval_id == approval_id]

    def list_recent(self, *, limit: int = 100) -> list[ApprovalNotification]:
        with self._lock:
            return list(self._items)[-limit:]

    @property
    def count(self) -> int:
        with self._lock:
            return len(self._items)
