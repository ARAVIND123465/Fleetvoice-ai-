# Approval Security Model

## Protections Implemented
- **Server-controlled authorization**: `X-Reviewer-Token` HMAC-SHA256 tokens signed with server secret; permissions are always re-derived from the server role matrix.
- **Production guardrail**: `DevReviewerAuthManager` raises `403` whenever `APP_ENV == "production"`.
- **Super Admin separation**: `platform_super_admin` explicitly holds zero customer operational approval permissions.
- **Public demo isolation**: `demo_*` tokens are rejected with `401`; `/public-preview` returns `can_approve: false`.
- **Replay & tamper resistance**: Deterministic SHA-256 `action_fingerprint` and optimistic `version` checks invalidate stale or altered actions.
- **Concurrency & idempotency**: Per-approval locking ensures a single terminal decision; idempotency keys block duplicate simulated executions; `mark_resumed` blocks duplicate LangGraph resumes.
- **Config hardening**: `APPROVAL_AUTO_APPROVE_ENABLED=true` and `APPROVAL_EXTERNAL_EXECUTION_ENABLED=true` fail fast at settings validation.
- **Audit disclosure**: In-memory audit events are sanitized (no secrets/model reasoning) and temporary for development only.
