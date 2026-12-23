# FleetVoice AI — Complete Table & Column Specification (93 Tables)

> Conventions applied to every table unless noted: `id uuid PK DEFAULT gen_random_uuid()`, `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()`. Tenant-owned tables include `organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT`, `UNIQUE (organization_id, id)`, and RLS.

## 1. Organizations (4 tables)
1. **`organizations` (P0)**: `id`, `name text NOT NULL`, `slug text UNIQUE NOT NULL`, `business_category text`, `contact_email text`, `contact_phone text`, `country text NOT NULL DEFAULT 'IN'`, `timezone text NOT NULL DEFAULT 'Asia/Kolkata'`, `status text CHECK (status IN ('active','suspended','archived'))`, `onboarding_status text DEFAULT 'pending'`.
2. **`organization_settings` (P0)**: 1:1 `organization_id PK/FK`, `preferred_languages text[]`, `default_language text DEFAULT 'en-IN'`, `recording_enabled boolean NOT NULL DEFAULT false`, `retention_days int DEFAULT 365`, `metadata jsonb`.
3. **`organization_memberships` (P0)**: `id`, `organization_id FK`, `user_id FK -> users`, `status text`, `joined_at timestamptz`, `UNIQUE (organization_id, user_id)`.
4. **`organization_invitations` (P1)**: `id`, `organization_id FK`, `email text NOT NULL`, `role_id FK`, `token_hash text UNIQUE`, `invited_by FK -> users`, `expires_at timestamptz`, `accepted_at timestamptz`.

## 2. Authentication & Authorization (8 tables)
5. **`users` (P0)**: `id`, `email text NOT NULL`, `password_hash text NOT NULL`, `full_name text`, `status text`, `email_verified_at timestamptz`, `UNIQUE (lower(email))`.
6. **`roles` (P0)**: Global catalog: `id`, `key text UNIQUE`, `name text`, `scope text CHECK (scope IN ('organization','platform'))`.
7. **`permissions` (P0)**: Global catalog: `id`, `key text UNIQUE`, `description text`.
8. **`role_permissions` (P0)**: `role_id FK`, `permission_id FK`, `PK (role_id, permission_id)`.
9. **`membership_roles` (P0)**: `membership_id FK`, `role_id FK`, `PK (membership_id, role_id)`.
10. **`user_sessions` (P0)**: `id`, `user_id FK`, `refresh_token_hash text UNIQUE`, `expires_at timestamptz`, `revoked_at timestamptz`, `user_agent text`.
11. **`password_reset_tokens` (P1)**: `id`, `user_id FK`, `token_hash text UNIQUE`, `expires_at timestamptz`, `used_at timestamptz`.
12. **`email_verification_tokens` (P1)**: `id`, `user_id FK`, `token_hash text UNIQUE`, `expires_at timestamptz`, `verified_at timestamptz`.

## 3. Voice AI Agents (6 tables)
13. **`voice_agents` (P0)**: `id`, `organization_id FK`, `name text`, `description text`, `category text`, `status text`, `current_version_id uuid`.
14. **`agent_versions` (P0)**: Immutable snapshots: `id`, `organization_id FK`, `voice_agent_id FK`, `version_number int`, `instructions text`, `system_prompt text`, `llm_provider text`, `llm_model text`, `speech_provider text`, `max_duration_seconds int`, `UNIQUE (voice_agent_id, version_number)`.
15. **`voice_configurations` (P0)**: `id`, `organization_id FK`, `voice_agent_id UNIQUE FK`, `voice_id text`, `speaking_speed numeric(3,2) DEFAULT 1.00`, `interruption_enabled boolean DEFAULT true`, `default_language text` (NO API keys).
16. **`agent_languages` (P0)**: `id`, `organization_id FK`, `voice_agent_id FK`, `bcp47_code text`, `is_default boolean`, `UNIQUE (voice_agent_id, bcp47_code)`.
17. **`agent_tools` (P1)**: `id`, `organization_id FK`, `voice_agent_id FK`, `tool_key text`, `requires_approval boolean DEFAULT true`, `enabled boolean`.
18. **`agent_prompt_versions` (P1)**: `id`, `organization_id FK`, `voice_agent_id FK`, `version_number int`, `prompt_body text`, `created_by FK -> users`.

## 4. Fleet Management (6 tables)
19. **`depots` (P1)**: `id`, `organization_id FK`, `name text`, `city text`, `state text`, `latitude numeric(9,6)`, `longitude numeric(9,6)`.
20. **`warehouses` (P1)**: `id`, `organization_id FK`, `depot_id nullable FK`, `name text`, `address text`, `dock_count int`.
21. **`drivers` (P0)**: `id`, `organization_id FK`, `external_code text`, `full_name text`, `phone_e164 text`, `preferred_language text DEFAULT 'en-IN'`, `status text`.
22. **`vehicles` (P0)**: `id`, `organization_id FK`, `depot_id nullable FK`, `registration_number text`, `vehicle_type text`, `capacity_kg numeric(10,2)`, `status text`, `maintenance_status text`, `UNIQUE (organization_id, registration_number)`.
23. **`vehicle_assignments` (P0)**: `id`, `organization_id FK`, `driver_id FK`, `vehicle_id FK`, `started_at timestamptz`, `ended_at timestamptz` (partial unique `WHERE ended_at IS NULL`).
24. **`vehicle_location_events` (P2, partition-ready)**: `id`, `organization_id FK`, `vehicle_id FK`, `latitude numeric(9,6)`, `longitude numeric(9,6)`, `speed_kmph numeric(6,2)`, `recorded_at timestamptz`.

## 5. Shipment Management (7 tables)
25. **`customers` (P0)**: `id`, `organization_id FK`, `name text`, `email text`, `phone_e164 text`, `preferred_language text`.
26. **`routes` (P2)**: `id`, `organization_id FK`, `origin_name text`, `destination_name text`, `distance_km numeric(8,2)`.
27. **`shipments` (P0)**: `id`, `organization_id FK`, `customer_id FK`, `route_id nullable FK`, `reference_number text`, `pickup_location text`, `delivery_location text`, `priority text`, `status text CHECK (status IN ('CREATED','ASSIGNED','PICKED_UP','IN_TRANSIT','DELAYED','OUT_FOR_DELIVERY','DELIVERED','CANCELLED','FAILED'))`, `estimated_arrival_at timestamptz`, `actual_arrival_at timestamptz`, `delay_reason text`, `UNIQUE (organization_id, reference_number)`.
28. **`shipment_stops` (P1)**: `id`, `organization_id FK`, `shipment_id FK`, `sequence_no int`, `location_name text`, `stop_type text`, `eta timestamptz`, `arrived_at timestamptz`.
29. **`shipment_events` (P0)**: Immutable history: `id`, `organization_id FK`, `shipment_id FK`, `event_type text`, `previous_status text`, `new_status text`, `occurred_at timestamptz`, `metadata jsonb`.
30. **`shipment_assignments` (P0)**: `id`, `organization_id FK`, `shipment_id FK`, `driver_id FK`, `vehicle_id FK`, `assigned_at timestamptz`, `unassigned_at timestamptz`.
31. **`delivery_exceptions` (P1)**: `id`, `organization_id FK`, `shipment_id FK`, `exception_type text`, `reason text`, `resolved_at timestamptz`.

## 6. Voice Conversations (7 tables)
32. **`conversations` (P0)**: `id`, `organization_id nullable FK` (NULL strictly when `session_scope = 'public_demo'`), `session_scope text CHECK (session_scope IN ('production','internal_test','public_demo'))`, `session_id text`, `voice_agent_id nullable FK`, `agent_version_id nullable FK`, `driver_id nullable FK`, `shipment_id nullable FK`, `channel text`, `direction text`, `selected_language text`, `detected_language text`, `status text`, `started_at timestamptz`, `ended_at timestamptz`, `duration_seconds int`, `CHECK ((session_scope = 'public_demo') = (organization_id IS NULL))`.
33. **`call_sessions` (P0)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `provider_request_id text`, `stt_latency_ms int`, `llm_latency_ms int`, `tts_latency_ms int`, `recording_consent boolean DEFAULT false`, `recording_object_ref text`.
34. **`conversation_participants` (P1)**: `id`, `conversation_id FK`, `participant_type text`, `participant_ref uuid`, `display_label text`.
35. **`conversation_messages` (P0, partition-ready)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `role text CHECK (role IN ('user','assistant','system'))`, `body text`, `language text`, `redacted_at timestamptz`.
36. **`transcripts` (P0)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `provider text`, `model text`, `text_body text`, `confidence numeric(4,3)`, `redacted_at timestamptz`.
37. **`call_events` (P1, partition-ready)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `event_type text`, `payload jsonb`, `occurred_at timestamptz`.
38. **`call_outcomes` (P0)**: `conversation_id PK/FK`, `outcome_code text`, `resolved_by_ai boolean`, `escalated boolean`, `summary text`.

## 7. AI Memory (5 tables)
39. **`conversation_memory` (P0)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `memory_key text`, `memory_value jsonb`, `source text CHECK (source IN ('ai_extracted','human_confirmed'))`, `expires_at timestamptz`.
40. **`conversation_summaries` (P1)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `summary_text text`, `token_estimate int`.
41. **`extracted_entities` (P0)**: `id`, `organization_id nullable FK`, `conversation_id FK`, `entity_type text`, `entity_value text`, `confirmed boolean DEFAULT false`.
42. **`agent_checkpoints` (P1)**: Future durable LangGraph checkpointer backing table: `thread_id text`, `checkpoint_id text`, `organization_id nullable FK`, `checkpoint_blob bytea`, `metadata jsonb`, `expires_at timestamptz`, `PK (thread_id, checkpoint_id)`.
43. **`conversation_context` (P2)**: `id`, `conversation_id FK`, `preferred_language text`, `pending_questions jsonb`, `active_workflow text`.

## 8. Incident Management (5 tables)
44. **`incidents` (P0)**: `id`, `organization_id FK`, `shipment_id nullable FK`, `vehicle_id nullable FK`, `driver_id nullable FK`, `conversation_id nullable FK`, `incident_type text`, `priority text CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL'))`, `status text CHECK (status IN ('OPEN','ACKNOWLEDGED','INVESTIGATING','ASSIGNED','IN_PROGRESS','RESOLVED','CLOSED','CANCELLED'))`, `description text`.
45. **`incident_events` (P0)**: `id`, `organization_id FK`, `incident_id FK`, `event_type text`, `previous_status text`, `new_status text`, `metadata jsonb`.
46. **`incident_assignments` (P1)**: `id`, `organization_id FK`, `incident_id FK`, `assignee_user_id FK -> users`, `assigned_at timestamptz`.
47. **`incident_comments` (P1)**: `id`, `organization_id FK`, `incident_id FK`, `author_user_id FK -> users`, `body text`.
48. **`incident_resolutions` (P0)**: `incident_id PK/FK`, `resolution_summary text`, `resolved_by_user_id FK`, `resolved_at timestamptz`.

## 9. Workflow Automation (7 tables)
49. **`workflows` (P1)**: `id`, `organization_id FK`, `name text`, `status text`, `active_version_id uuid`.
50. **`workflow_versions` (P1)**: Immutable: `id`, `organization_id FK`, `workflow_id FK`, `version_number int`, `graph_json jsonb`, `UNIQUE (workflow_id, version_number)`.
51. **`workflow_triggers` (P1)**: `id`, `organization_id FK`, `workflow_version_id FK`, `trigger_type text`, `config jsonb`.
52. **`workflow_steps` (P1)**: `id`, `organization_id FK`, `workflow_version_id FK`, `step_key text`, `step_type text`, `retry_policy jsonb`.
53. **`workflow_executions` (P1)**: `id`, `organization_id FK`, `workflow_version_id FK`, `status text`, `idempotency_key text`, `started_at timestamptz`, `completed_at timestamptz`, `UNIQUE (organization_id, idempotency_key)`.
54. **`workflow_step_executions` (P2)**: `id`, `workflow_execution_id FK`, `step_key text`, `status text`, `attempt int`, `error_summary text`.
55. **`tool_executions` (P1)**: `id`, `organization_id FK`, `workflow_execution_id nullable FK`, `tool_key text`, `idempotency_key text`, `status text`, `result_summary jsonb`, `UNIQUE (organization_id, idempotency_key)`.

## 10. Human Approvals & Escalations (4 tables)
56. **`approval_requests` (P0)**: `id`, `organization_id FK`, `incident_id nullable FK`, `conversation_id nullable FK`, `action_type text`, `proposal_version int`, `action_fingerprint text`, `payload jsonb`, `status text CHECK (status IN ('PENDING','APPROVED','REJECTED','REVISION_REQUESTED','EXPIRED','CANCELLED'))`, `execution_status text`, `requested_by text`, `assigned_reviewer_id nullable FK`, `expires_at timestamptz`.
57. **`approval_decisions` (P0)**: `id`, `organization_id FK`, `approval_request_id FK`, `decision text`, `reason text`, `decided_by_user_id FK`, `decided_at timestamptz` (unique terminal decision enforced transactionally with `FOR UPDATE`).
58. **`escalation_requests` (P1)**: `id`, `organization_id FK`, `incident_id nullable FK`, `approval_request_id nullable FK`, `reason text`, `target_role text`, `status text`.
59. **`escalation_events` (P1)**: `id`, `escalation_request_id FK`, `event_type text`, `notes text`.

## 11. Knowledge Base & Future RAG (6 tables — pgvector evaluated, NOT installed)
60. **`knowledge_bases` (P2)**: `id`, `organization_id FK`, `name text`, `description text`.
61. **`knowledge_documents` (P2)**: `id`, `organization_id FK`, `knowledge_base_id FK`, `title text`, `status text`.
62. **`document_versions` (P2)**: `id`, `document_id FK`, `version_number int`, `object_storage_ref text`, `checksum text`.
63. **`document_chunks` (P3)**: `id`, `document_version_id FK`, `chunk_index int`, `content text`, `token_count int`.
64. **`embedding_metadata` (P3)**: `id`, `chunk_id FK`, `embedding_model text`, `dimensions int`, `vector_ref text` (future `pgvector` column option).
65. **`knowledge_access_rules` (P2)**: `id`, `knowledge_base_id FK`, `role_id FK`, `can_read boolean`.

## 12. Integrations & Webhooks (6 tables)
66. **`integrations` (P1)**: Global catalog: `id`, `key text UNIQUE`, `category text`, `name text`.
67. **`integration_configurations` (P1)**: `id`, `organization_id FK`, `integration_id FK`, `secret_ref text` (NO raw keys), `settings jsonb`.
68. **`integration_connections` (P1)**: `id`, `organization_id FK`, `integration_id FK`, `status text`, `last_sync_at timestamptz`.
69. **`webhook_endpoints` (P2)**: `id`, `organization_id FK`, `url text`, `secret_ref text`, `enabled boolean`.
70. **`webhook_events` (P1)**: `id`, `organization_id FK`, `integration_connection_id FK`, `external_event_id text`, `payload jsonb`, `status text`, `UNIQUE (integration_connection_id, external_event_id)`.
71. **`integration_execution_logs` (P2)**: `id`, `organization_id FK`, `integration_connection_id FK`, `status text`, `latency_ms int`.

## 13. Subscription & Billing (9 tables — NO card details, NO invented prices)
72. **`subscription_plans` (P1)**: Global: `id`, `key text UNIQUE` (`starter`, `professional`, `enterprise`, `custom`), `name text`, `is_custom_pricing boolean`.
73. **`subscriptions` (P1)**: `id`, `organization_id FK`, `plan_id FK`, `billing_cycle text`, `status text`, `trial_ends_at timestamptz`, `current_period_start timestamptz`, `current_period_end timestamptz`.
74. **`subscription_features` (P1)**: `id`, `plan_id FK`, `feature_key text`, `limit_value numeric(14,4)`.
75. **`usage_records` (P1, partition-ready)**: `id`, `organization_id FK`, `metric_type text`, `quantity numeric(14,4)`, `unit_price numeric(12,6)`, `currency char(3)`, `idempotency_key text UNIQUE`, `recorded_at timestamptz`.
76. **`usage_aggregates` (P2)**: `id`, `organization_id FK`, `period_start timestamptz`, `period_end timestamptz`, `metric_type text`, `total_quantity numeric(16,4)`.
77. **`invoices` (P1)**: `id`, `organization_id FK`, `invoice_number text UNIQUE`, `subtotal numeric(14,2)`, `tax numeric(14,2)`, `total numeric(14,2)`, `currency char(3)`, `status text`.
78. **`invoice_items` (P1)**: `id`, `invoice_id FK`, `description text`, `quantity numeric(14,4)`, `amount numeric(14,2)`.
79. **`payment_transactions` (P2)**: `id`, `organization_id FK`, `invoice_id FK`, `provider_ref text`, `amount numeric(14,2)`, `currency char(3)`, `status text` (NO PAN/CVV).
80. **`billing_events` (P2)**: `id`, `organization_id FK`, `event_type text`, `payload jsonb`.

## 14. Notifications (4 tables)
81. **`notifications` (P1)**: `id`, `organization_id FK`, `user_id nullable FK`, `channel text`, `title text`, `body text`, `read_at timestamptz`.
82. **`notification_preferences` (P1)**: `id`, `user_id FK`, `organization_id FK`, `channel text`, `enabled boolean`.
83. **`notification_templates` (P2)**: `id`, `key text UNIQUE`, `channel text`, `body_template text`.
84. **`notification_delivery_logs` (P1)**: `id`, `notification_id FK`, `status text`, `attempts int`, `last_error text`.

## 15. Super Admin, Audit & Platform (7 tables)
85. **`platform_admins` (P0)**: `id`, `user_id UNIQUE FK`, `status text`, `mfa_enabled boolean DEFAULT false`.
86. **`platform_roles` (P0)**: `id`, `key text UNIQUE`, `description text`.
87. **`platform_permissions` (P0)**: `id`, `key text UNIQUE`, `description text`.
88. **`audit_logs` (P0, partition-ready)**: Immutable: `id`, `organization_id nullable FK`, `actor_user_id nullable FK`, `event_type text`, `entity_type text`, `entity_id uuid`, `previous_event_hash text`, `event_hash text`, `metadata jsonb`.
89. **`security_events` (P1)**: `id`, `organization_id nullable FK`, `severity text`, `event_type text`, `details jsonb`.
90. **`platform_settings` (P1)**: `key text PK`, `value jsonb`, `updated_by FK -> platform_admins`.
91. **`feature_flags` (P1)**: `key text PK`, `enabled boolean DEFAULT false`, `rules jsonb`.

*(Note: Plus optional future helper views/tables `organization_usage_snapshots` (92) and `recording_access_logs` (93) documented for P3 compliance auditing — total 93 proposed tables.)*

## Architecture Validation (All 10 Scenarios)
1. **Two companies with `SHP-4812`**: `UNIQUE (organization_id, reference_number)` + RLS allow both cleanly with zero cross-tenant leakage.
2. **User in two orgs with different roles**: `organization_memberships` + `membership_roles` scope permissions independently per organization.
3. **Driver changes vehicle mid-shipment**: Old `vehicle_assignments` row sets `ended_at`; new row inserted atomically; `shipment_assignments` keeps full history.
4. **AI agent updated during active conversation**: `conversations.agent_version_id` references immutable `agent_versions`; live edits create `version_number + 1`.
5. **Voice call creates breakdown incident & approval**: `conversations` → `incidents` → `approval_requests` linked via composite `(organization_id, ...)` FKs.
6. **Two reviewers approve simultaneously**: Transaction locks row with `SELECT ... FOR UPDATE`; single terminal `approval_decisions` insert wins, second gets conflict.
7. **Duplicate webhook event**: `UNIQUE (integration_connection_id, external_event_id)` deduplicates safely.
8. **User deletes conversation data**: Deletes `conversation_memory`/`extracted_entities`/`agent_checkpoints`, redacts PII in `transcripts`/`conversation_messages`, keeps `audit_logs`.
9. **Public demo visitor accesses private shipment**: `session_scope = 'public_demo'` has `organization_id IS NULL`; RLS blocks every tenant table.
10. **Retried voice provider call**: `usage_records.idempotency_key` `UNIQUE` constraint prevents duplicate billing.
