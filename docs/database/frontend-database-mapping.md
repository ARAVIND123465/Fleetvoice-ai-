# Frontend Feature → Database Table Mapping

| Frontend Module / Store | Existing Types | Proposed PostgreSQL Tables |
|-------------------------|----------------|----------------------------|
| Auth & Workspace (`auth.store.ts`, `workspace.store.ts`) | `workspace.types.ts`, `permission.types.ts` | `users`, `user_sessions`, `organizations`, `organization_memberships`, `roles`, `permissions`, `role_permissions`, `membership_roles` |
| Onboarding (`onboarding.store.ts`) | `onboarding.types.ts` | `organizations`, `organization_settings`, `organization_invitations` |
| Voice Agent Studio (`voiceAgents.store.ts`) | `voiceAgent.types.ts`, `agentTool.types.ts` | `voice_agents`, `agent_versions`, `voice_configurations`, `agent_languages`, `agent_tools`, `agent_prompt_versions` |
| Live Calls & History (`conversations.store.ts`) | `call.types.ts`, `conversation.types.ts` | `conversations`, `call_sessions`, `conversation_participants`, `conversation_messages`, `transcripts`, `call_events`, `call_outcomes` |
| Live Voice AI Memory (`src/features/voice-ai/`) | `backend/app/schemas/memory.py` | `conversation_memory`, `conversation_summaries`, `extracted_entities`, `agent_checkpoints` |
| Fleet & Drivers (`fleet.store.ts`, `drivers.store.ts`) | `fleet.types.ts`, `driver.types.ts`, `assignment.types.ts` | `depots`, `warehouses`, `drivers`, `vehicles`, `vehicle_assignments`, `vehicle_location_events` |
| Shipments & Trips (`shipments.store.ts`, `customers.store.ts`) | `shipment.types.ts`, `customer.types.ts`, `trip.types.ts` | `customers`, `routes`, `shipments`, `shipment_stops`, `shipment_events`, `shipment_assignments`, `delivery_exceptions` |
| Incidents (`incidents.store.ts`) | `incident.types.ts`, `recovery.types.ts` | `incidents`, `incident_events`, `incident_assignments`, `incident_comments`, `incident_resolutions` |
| Approvals (`approvals.store.ts`, `src/features/approvals/`) | `approval.types.ts` | `approval_requests`, `approval_decisions`, `escalation_requests`, `escalation_events` |
| Workflows (`workflows.store.ts`) | `workflow.types.ts`, `workflowExecution.types.ts` | `workflows`, `workflow_versions`, `workflow_triggers`, `workflow_steps`, `workflow_executions`, `workflow_step_executions`, `tool_executions` |
| Knowledge Base (`knowledgeBase.store.ts`) | `knowledgeBase.types.ts`, `document.types.ts` | `knowledge_bases`, `knowledge_documents`, `document_versions`, `document_chunks`, `embedding_metadata`, `knowledge_access_rules` |
| Integrations (`integrations.store.ts`, `webhooks.store.ts`) | `integration.types.ts`, `webhook.types.ts` | `integrations`, `integration_configurations`, `integration_connections`, `webhook_endpoints`, `webhook_events`, `integration_execution_logs` |
| Billing & Usage (`billing.store.ts`, `usage.store.ts`) | `billing.types.ts`, `subscription.types.ts`, `invoice.types.ts` | `subscription_plans`, `subscriptions`, `subscription_features`, `usage_records`, `usage_aggregates`, `invoices`, `invoice_items`, `payment_transactions`, `billing_events` |
| Notifications (`notifications.store.ts`) | `notification.types.ts` | `notifications`, `notification_preferences`, `notification_templates`, `notification_delivery_logs` |
| Audit & Super Admin (`audit.store.ts`, `superAdmin.store.ts`) | `audit.types.ts`, `superAdmin.types.ts` | `platform_admins`, `platform_roles`, `platform_permissions`, `audit_logs`, `security_events`, `platform_settings`, `feature_flags` |
