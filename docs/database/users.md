# Users Table (`users`)

Global platform identity (`backend/app/models/user.py`). Never stores organization-specific roles or plaintext credentials (credentials deferred to Phase 4).

- Primary key: `id` (`uuid`).
- Unique identity: `normalized_email` (lowercased, trimmed).
- Statuses: `PENDING`, `ACTIVE`, `INACTIVE`, `SUSPENDED`, `ARCHIVED`.
- Soft delete: `deleted_at`.
- Global suspension immediately blocks access across every organization membership.
