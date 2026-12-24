# Authorization Architecture

Implemented in `backend/app/services/authorization_service.py` using **deny-by-default** evaluation:
1. Trusted authenticated identity (`get_current_principal` fails closed with `401` until Phase 4 JWT auth).
2. Active `User` status.
3. Active `Organization` status.
4. Active `OrganizationMembership`.
5. Active assigned `Role` rows belonging to the **same** organization.
6. Explicit permission code lookup in `role_permissions` → `permissions`.

Safeguards:
- Last active `organization-owner` cannot be removed, suspended, or stripped of the owner role.
- Protected system roles cannot be modified or deleted.
- Only an existing `organization-owner` can assign the `organization-owner` role.
- Platform Super Admin permissions are queried strictly against `platform_admins`, never `roles`.
