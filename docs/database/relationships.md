# Database Relationships & Consistency Rules

## 1. Cardinality Summary
- **One-to-One**:
  - `organizations` 1:1 `organization_settings`
  - `voice_agents` 1:1 `voice_configurations` (default config; version snapshots live in `agent_versions`)
  - `incidents` 1:0..1 `incident_resolutions`
  - `conversations` 1:0..1 `call_outcomes`
- **One-to-Many**:
  - `organizations` 1:N `drivers`, `vehicles`, `customers`, `shipments`, `voice_agents`, `conversations`, `incidents`, `workflows`, `approval_requests`, `knowledge_bases`, `integrations`, `notifications`, `subscriptions`
  - `users` 1:N `organization_memberships`, `user_sessions`
  - `voice_agents` 1:N `agent_versions`, `agent_prompt_versions`, `agent_languages`, `agent_tools`
  - `shipments` 1:N `shipment_stops`, `shipment_events`, `shipment_assignments`, `delivery_exceptions`
  - `conversations` 1:N `call_sessions`, `conversation_participants`, `conversation_messages`, `transcripts`, `call_events`, `extracted_entities`
  - `workflows` 1:N `workflow_versions`, `workflow_triggers`, `workflow_steps`, `workflow_executions`
  - `approval_requests` 1:N `approval_decisions`, `escalation_requests`
- **Many-to-Many**:
  - `users` N:M `organizations` via `organization_memberships`
  - `roles` N:M `permissions` via `role_permissions`
  - `organization_memberships` N:M `roles` via `membership_roles`
  - `subscription_plans` N:M features via `subscription_features`

## 2. Transactional Consistency Boundaries
1. **Approval Decision + Guarded Execution**: Updating `approval_requests.status`, inserting `approval_decisions`, and emitting `audit_logs` MUST occur in one transaction with `SELECT ... FOR UPDATE` row locking to prevent double-approval races.
2. **Shipment Status Transition**: Updating `shipments.status` and appending `shipment_events` occur atomically in one transaction.
3. **Driver/Vehicle Reassignment**: Closing the active `vehicle_assignments` row (`ended_at = now()`) and inserting the new assignment occur atomically; partial unique index enforces at most one active assignment per vehicle.
4. **Usage Metering**: Writing `usage_records` uses a unique `idempotency_key` so retried provider calls never double-charge.
5. **Webhook Deduplication**: Inserting `webhook_events` enforces `UNIQUE (integration_connection_id, external_event_id)`.

## 3. Deletion Behavior
- Core parent entities (`organizations`, `users`, `shipments`, `invoices`, `audit_logs`): **`ON DELETE RESTRICT`** (soft-archive via `status` / `deleted_at` where appropriate).
- Pure child snapshots/events (`shipment_stops`, `agent_languages`, `conversation_messages`): `ON DELETE CASCADE` (except compliance-held `audit_logs`).
- Nullable operational references (e.g. `incidents.driver_id`): `ON DELETE SET NULL`.
