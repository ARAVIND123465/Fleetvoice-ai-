# Roles & Permissions

- **`roles`**: Organization-scoped with `UNIQUE (organization_id, slug)` and `is_system_role` protection (7 default system roles seeded idempotently via `app.core.rbac.seed_default_org_roles`).
- **`permissions`**: Global reusable catalog of **63 atomic permission codes** (`dashboard`, `organization`, `members`, `roles`, `permissions`, `agents`, `calls`, `drivers`, `vehicles`, `shipments`, `incidents`, `workflows`, `approvals`, `knowledge`, `integrations`, `analytics`, `billing`, `audit`).
- **`role_permissions`** & **`membership_roles`**: Composite FKs prevent cross-organization role assignment.
- **`platform_admins` / `platform_roles` / `platform_permissions`**: Strictly separated from organization roles.
