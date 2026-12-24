# Tenant Isolation Implementation

- **No global mutable tenant state**: `TenantContext` (`backend/app/core/tenancy.py`) is created per request from a server-verified `AuthenticatedPrincipal`.
- **Fail-closed authorization boundary**: `get_current_principal()` in `backend/app/dependencies/organization.py` raises `401 AUTHENTICATION_REQUIRED` until Phase 3 Task 04 implements verified JWT/session auth.
- **Service guards**:
  - `ensure_org_access(principal, organization_id)` blocks cross-tenant reads/updates/deletes with `403 TENANT_ACCESS_DENIED`.
  - `ensure_org_operational(status)` blocks mutations on `SUSPENDED` or `ARCHIVED` organizations with `403 ORGANIZATION_RESTRICTED`.
- **PostgreSQL RLS**: `apply_postgres_tenant_context(session, org_id)` runs `SELECT set_config('app.current_org_id', :org_id, true)` (transaction-local) so pooled connections never leak tenant identity across requests.
