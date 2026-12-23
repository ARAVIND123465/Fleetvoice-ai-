# Multi-Tenancy Strategy

## 1. Isolation Model
**Shared Database, Shared Schema, Discriminator Column (`organization_id`) + PostgreSQL Row Level Security (RLS).**

Every tenant-owned table includes:
```sql
organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT
```
(Global catalog tables such as `roles`, `permissions`, `subscription_plans`, `platform_settings`, and `feature_flags` do not carry a tenant owner.)

## 2. Tenant-Scoped Uniqueness & Composite Foreign Keys
To make cross-tenant links impossible even under application bugs:
- `UNIQUE (organization_id, id)` on parent entities (`drivers`, `vehicles`, `shipments`, `voice_agents`, `conversations`, `incidents`, `workflows`, `approval_requests`).
- Composite foreign keys on child entities:
  `FOREIGN KEY (organization_id, shipment_id) REFERENCES shipments(organization_id, id)`
- Tenant-scoped natural keys:
  - `shipments`: `UNIQUE (organization_id, reference_number)` → Company A and Company B can both hold `SHP-4812`.
  - `vehicles`: `UNIQUE (organization_id, registration_number)`
  - `organizations`: `UNIQUE (slug)` (global).

## 3. PostgreSQL Row Level Security (RLS)
```sql
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_shipments ON shipments
  USING (organization_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);
```

## 4. Connection Pool & Background Worker Context
- Every request transaction MUST call `SELECT set_config('app.current_org_id', :org_id, true);` (local to the current transaction — **never** session-scoped across pooled connections).
- Background workers read `organization_id` from the persisted job record and establish transaction-local `app.current_org_id` before executing queries.
- Never trust `organization_id` directly from frontend JSON/headers; always derive it from verified `organization_memberships` for the authenticated user.

## 5. Platform Super Admin & Public Demo Boundaries
- **Platform Super Admin** uses a separate `platform_admins` table with `platform_roles` / `platform_permissions` — never auto-granted customer `organization_memberships` or operational approval rights.
- **Public Demo** records use `session_scope = 'public_demo'` with `organization_id IS NULL` and cannot satisfy any tenant RLS policy.
