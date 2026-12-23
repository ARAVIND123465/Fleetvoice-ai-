"""Thread-safe in-memory ApprovalRepository with per-approval locks and idempotency.

NOTE:
In-memory storage is volatile: restarts lose pending approvals, decisions, and execution IDs.
Repository interface is kept modular for future PostgreSQL migration.
"""

import threading
from collections import OrderedDict

from app.ai.approvals.exceptions import ApprovalLimitExceededError, ApprovalNotFoundError
from app.ai.approvals.schemas import ApprovalLifecycleStatus, ApprovalRequest


class InMemoryApprovalRepository:
    """Thread-safe bounded in-memory repository for ApprovalRequest records."""

    def __init__(self, *, max_pending_per_session: int = 10, max_total: int = 500) -> None:
        self._max_pending_per_session = max_pending_per_session
        self._max_total = max_total
        self._store: OrderedDict[str, ApprovalRequest] = OrderedDict()
        self._idempotency_index: dict[str, str] = {}
        self._executed_keys: set[str] = set()
        self._resumed_approvals: set[str] = set()
        self._approval_locks: dict[str, threading.Lock] = {}
        self._lock = threading.Lock()

    def get_approval_lock(self, approval_id: str) -> threading.Lock:
        with self._lock:
            lock = self._approval_locks.get(approval_id)
            if lock is None:
                lock = threading.Lock()
                self._approval_locks[approval_id] = lock
            return lock

    def get_by_idempotency_key(self, idempotency_key: str) -> ApprovalRequest | None:
        with self._lock:
            aid = self._idempotency_index.get(idempotency_key)
            if aid is None:
                return None
            return self._store.get(aid)

    def create_or_get(self, req: ApprovalRequest) -> tuple[ApprovalRequest, bool]:
        """Idempotently store a new approval request, enforcing per-session pending cap."""
        with self._lock:
            existing_id = self._idempotency_index.get(req.idempotency_key)
            if existing_id and existing_id in self._store:
                return self._store[existing_id], False

            pending_count = sum(
                1
                for item in self._store.values()
                if item.session_id == req.session_id
                and item.status == ApprovalLifecycleStatus.PENDING
            )
            if pending_count >= self._max_pending_per_session:
                raise ApprovalLimitExceededError(
                    f"Session '{req.session_id}' already has {pending_count} pending approvals."
                )

            while len(self._store) >= self._max_total:
                oldest_id, oldest = self._store.popitem(last=False)
                self._idempotency_index.pop(oldest.idempotency_key, None)
                self._approval_locks.pop(oldest_id, None)

            self._store[req.approval_id] = req
            self._idempotency_index[req.idempotency_key] = req.approval_id
            return req, True

    def get(self, approval_id: str) -> ApprovalRequest:
        with self._lock:
            item = self._store.get(approval_id)
            if item is None:
                raise ApprovalNotFoundError(f"Approval '{approval_id}' was not found.")
            return item

    def save(self, req: ApprovalRequest) -> ApprovalRequest:
        with self._lock:
            self._store[req.approval_id] = req
            self._store.move_to_end(req.approval_id)
            return req

    def list_all(self) -> list[ApprovalRequest]:
        with self._lock:
            return list(reversed(self._store.values()))

    def list_for_session(self, session_id: str) -> list[ApprovalRequest]:
        with self._lock:
            return [r for r in self._store.values() if r.session_id == session_id]

    def executed_idempotency_keys(self) -> set[str]:
        with self._lock:
            return set(self._executed_keys)

    def mark_executed_key(self, idempotency_key: str) -> bool:
        """Atomically record an execution idempotency key; returns False if already executed."""
        with self._lock:
            if idempotency_key in self._executed_keys:
                return False
            self._executed_keys.add(idempotency_key)
            return True

    def mark_resumed(self, approval_id: str) -> bool:
        """Atomically guard against duplicate LangGraph resume operations."""
        with self._lock:
            if approval_id in self._resumed_approvals:
                return False
            self._resumed_approvals.add(approval_id)
            return True

    def is_resumed(self, approval_id: str) -> bool:
        with self._lock:
            return approval_id in self._resumed_approvals
