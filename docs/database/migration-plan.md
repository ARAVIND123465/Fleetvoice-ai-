# Migration Plan & Dependency Order

Execute migrations incrementally across future Phase 3 tasks via Alembic (zero manual DDL in production):

1. **Wave 1 — Core Tenancy & Identity (Task 03)**:
   `organizations`, `organization_settings`, `users`, `roles`, `permissions`, `role_permissions`, `organization_memberships`, `membership_roles`, `user_sessions`, `platform_admins`, `platform_roles`, `platform_permissions`, `audit_logs` + RLS policy helpers.
2. **Wave 2 — Voice Agents & Fleet/Shipments (Task 04)**:
   `voice_agents`, `agent_versions`, `voice_configurations`, `agent_languages`, `depots`, `warehouses`, `drivers`, `vehicles`, `vehicle_assignments`, `customers`, `shipments`, `shipment_events`, `shipment_assignments`.
3. **Wave 3 — Voice Conversations, Memory & Incidents (Task 05)**:
   `conversations`, `call_sessions`, `conversation_messages`, `transcripts`, `call_outcomes`, `conversation_memory`, `extracted_entities`, `conversation_summaries`, `agent_checkpoints`, `incidents`, `incident_events`, `incident_resolutions`.
4. **Wave 4 — Approvals, Workflows & Integrations (Task 06)**:
   `approval_requests`, `approval_decisions`, `escalation_requests`, `escalation_events`, `workflows`, `workflow_versions`, `workflow_triggers`, `workflow_steps`, `workflow_executions`, `tool_executions`, `integrations`, `integration_configurations`, `integration_connections`, `webhook_events`.
5. **Wave 5 — Billing, Notifications & RAG (Task 07+)**:
   `subscription_plans`, `subscriptions`, `subscription_features`, `usage_records`, `invoices`, `invoice_items`, `notifications`, `notification_preferences`, `notification_delivery_logs`, then optional `knowledge_bases` / `document_chunks` / `pgvector`.
