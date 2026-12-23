# Escalation Management

Implemented in `backend/app/ai/approvals/escalation_manager.py`.

## Triggers
- Pending approval waiting beyond `APPROVAL_ESCALATION_AFTER_SECONDS` (default: `300s`).
- Explicit reviewer escalation via `POST /api/v1/approvals/{approval_id}/escalate`.
- High-priority or emergency incidents.

## Guarantees
- Every escalation creates a structured `EscalationRecord` (`escalation_id`, `incident_id`, `approval_id`, `reason`, `priority`, `target_role`, `created_at`, `status`, `simulation=true`).
- Escalation **never** automatically authorizes the underlying action.
- No real human is paged, emailed, or messaged; internal notifications remain bounded and in-memory.
