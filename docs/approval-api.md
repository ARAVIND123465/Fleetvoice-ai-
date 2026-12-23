# Approval API Reference

Mounted under `/api/v1/approvals` (`backend/app/api/v1/endpoints/approvals.py`).

## Endpoints
- `POST /api/v1/approvals/reviewer-session` — Mint short-lived dev-only HMAC reviewer token (`X-Reviewer-Token`). Disabled in `production`.
- `GET /api/v1/approvals/public-preview` — Read-only fictional preview for public visitors (`can_approve: false`).
- `GET /api/v1/approvals/statistics` — Aggregate counts (static route registered before `/{approval_id}`).
- `GET /api/v1/approvals` — Paginated, filterable approval list (`status`, `action_type`, `priority`, `incident_id`, `session_id`).
- `GET /api/v1/approvals/{approval_id}` — Fetch one approval request.
- `POST /api/v1/approvals/{approval_id}/approve` — Approve exact action fingerprint/version and execute in simulation.
- `POST /api/v1/approvals/{approval_id}/reject` — Reject with mandatory `reason`.
- `POST /api/v1/approvals/{approval_id}/request-revision` — Request revision with mandatory `feedback`.
- `POST /api/v1/approvals/{approval_id}/cancel` — Cancel pending request.
- `POST /api/v1/approvals/{approval_id}/escalate` — Create escalation without auto-approving.
- `GET /api/v1/approvals/{approval_id}/timeline` — Return temporary in-memory audit events, escalations, and notifications.
