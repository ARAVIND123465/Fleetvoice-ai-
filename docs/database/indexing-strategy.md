# Indexing & Partitioning Strategy

## 1. Core Indexes
- **Tenant prefix**: Nearly every multi-tenant lookup leads with `organization_id` so PostgreSQL serves RLS + filter predicates in a single index scan.
- **Users & Auth**: `UNIQUE (lower(email))` on `users`; `idx_user_sessions_user_expires (user_id, expires_at)`.
- **Shipments**: `UNIQUE (organization_id, reference_number)`; `idx_shipments_org_status_eta (organization_id, status, estimated_arrival_at)`.
- **Fleet**: `UNIQUE (organization_id, registration_number)` on `vehicles`; partial unique index `uq_vehicle_assignments_active ON vehicle_assignments(organization_id, vehicle_id) WHERE ended_at IS NULL`.
- **Drivers**: `idx_drivers_org_phone (organization_id, phone_e164)`; `idx_drivers_org_status (organization_id, status)`.
- **Conversations & Calls**: `idx_conversations_org_started (organization_id, started_at DESC)`; `idx_call_sessions_org_status (organization_id, status)`.
- **Incidents**: `idx_incidents_org_status_priority (organization_id, status, priority, created_at DESC)`.
- **Workflows**: `idx_workflow_exec_org_status (organization_id, status, started_at DESC)`; `UNIQUE (organization_id, idempotency_key)` on `tool_executions`.
- **Approvals**: `idx_approvals_org_status_expires (organization_id, status, expires_at) WHERE status = 'PENDING'`.
- **Billing**: `idx_usage_org_period (organization_id, billing_period_start, metric_type)`; `UNIQUE (idempotency_key)` on `usage_records`.
- **Audit**: `idx_audit_org_created (organization_id, created_at DESC)`.

## 2. Partitioning Evaluation (Future Scale — P3)
Avoid premature partitioning for P0. Once row volume justifies it (>20M rows/table), apply **monthly RANGE partitioning** by `created_at` on:
1. `vehicle_location_events`
2. `call_events`
3. `conversation_messages`
4. `audit_logs`
5. `usage_records`
