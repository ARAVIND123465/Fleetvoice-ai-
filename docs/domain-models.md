# Domain Models Reference

All domain interfaces reside under `src/types/*.types.ts` with strict TypeScript enabled (`0` `any` annotations).

## Core Entity Relationships

- **Organization & Workspace (`workspace.types.ts`, `organization.types.ts`)**: `WorkspaceSummary` scopes UI stores via `workspaceId` (`ws-primary`, `ws-west-freight`, `ws-coldchain`).
- **Voice AI (`voiceAgent.types.ts`, `conversation.types.ts`)**: `VoiceAgent` binds multilingual prompts (`English`, `Tamil`, `Hindi`, `Kannada`), allowed business tools, knowledge collections, and safety escalation gates. `ConversationRecord` models call turns, confidence scores, tool invocation summaries, and outcome tags.
- **Fleet, Drivers, Shipments & Trips (`fleet.types.ts`, `driver.types.ts`, `shipment.types.ts`, `trip.types.ts`, `geofence.types.ts`)**: Represents trucks, compliance document expiries, multi-stop corridor routes, customers, depot warehouses, and geofences.
- **Incidents, Recovery & Human Approvals (`incident.types.ts`, `recovery.types.ts`, `approval.types.ts`)**: `IncidentRecord` links breakdowns/delays to `ApprovalRequest` items enforcing self-approval prevention and separating human `Approved` signoff from simulated `Executed` actions.
- **Workflows & Knowledge RAG (`workflow.types.ts`, `workflowExecution.types.ts`, `knowledgeBase.types.ts`, `retrieval.types.ts`)**: Node-graph triggers, conditions, API actions, approval gates, knowledge collections, chunk indexes, and simulated retrieval traces.
- **Integrations & MCP (`integration.types.ts`, `apiConnector.types.ts`, `webhook.types.ts`, `mcp.types.ts`)**: Redacted REST connectors, HMAC webhook metadata, and MCP tool definitions.
- **Audit Logs & Platform Admin (`audit.types.ts`, `superAdmin.types.ts`)**:
  - `AuditEvent` records are frozen (`Object.freeze`) append-only objects with `idempotencyKey`, `correlationId`, redacted `beforeFields`/`afterFields`, and separate `AuditReviewNote` annotations.
  - `PlatformOrganization`, `PlatformSubscriptionRecord`, `PlanVersionConfig`, `FeatureFlag`, `PlatformIncident`, `SupportTicket`, and `PlatformAuditEvent` power `/superadmin/*` in strict separation from customer tenant data.
