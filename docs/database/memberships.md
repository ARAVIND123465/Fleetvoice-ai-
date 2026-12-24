# Organization Memberships (`organization_memberships`)

Tenant-scoped link between global `users` and `organizations` (`backend/app/models/organization_membership.py`).

- Unique constraint: `(organization_id, user_id)`.
- Composite unique key: `(organization_id, id)` used by `membership_roles` to guarantee cross-tenant role assignments are impossible.
- Statuses: `INVITED`, `ACTIVE`, `SUSPENDED`, `REMOVED`.
- Removing a membership in Company A never deletes the global `User` or affects Company B.
