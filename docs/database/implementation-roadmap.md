# Implementation Roadmap & Minimum Viable Database Schema

## Priority Classification
- **P0 (MVDS — Minimum Viable Database Schema, 31 tables)**:
  - Organizations: `organizations`, `organization_settings`, `organization_memberships`
  - Auth/RBAC: `users`, `roles`, `permissions`, `role_permissions`, `membership_roles`, `user_sessions`
  - Voice Agents: `voice_agents`, `agent_versions`, `voice_configurations`, `agent_languages`
  - Fleet & Shipments: `drivers`, `vehicles`, `vehicle_assignments`, `customers`, `shipments`, `shipment_events`, `shipment_assignments`
  - Conversations & Memory: `conversations`, `call_sessions`, `conversation_messages`, `transcripts`, `call_outcomes`, `conversation_memory`, `extracted_entities`
  - Incidents & Approvals: `incidents`, `incident_events`, `incident_resolutions`, `approval_requests`, `approval_decisions`
  - Platform/Audit: `platform_admins`, `platform_roles`, `platform_permissions`, `audit_logs`
- **P1**: Invitations, password/email tokens, `agent_tools`, `agent_prompt_versions`, `depots`, `warehouses`, `shipment_stops`, `delivery_exceptions`, `conversation_participants`, `call_events`, `conversation_summaries`, `agent_checkpoints`, workflows, escalations, core integrations, billing/usage/invoices, notifications, `security_events`, `platform_settings`, `feature_flags`.
- **P2**: `vehicle_location_events`, `routes`, `conversation_context`, `workflow_step_executions`, `knowledge_bases`, `knowledge_documents`, `document_versions`, `knowledge_access_rules`, `webhook_endpoints`, `integration_execution_logs`, `usage_aggregates`, `payment_transactions`, `billing_events`, `notification_templates`.
- **P3**: `document_chunks`, `embedding_metadata` (`pgvector` future evaluation), monthly partitioning, `organization_usage_snapshots`, `recording_access_logs`.

## Recommendation
Implement **P0 first** across Phase 3 Tasks 03–05 with RLS enabled on every tenant table before adding P1/P2 enterprise modules. Do **not** install `pgvector` or partition tables prematurely.
