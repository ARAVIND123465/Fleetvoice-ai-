# Backend Handoff Guide (Phase 2 Readiness)

FleetVoice AI Phase 1 has established the complete multi-tenant SaaS UX, domain models, typed contracts, RBAC permissions matrix, and append-only audit schemas ready for FastAPI + PostgreSQL + telephony integration in Phase 2.

## 1. Typed Integration Surface

Start cleanly from [`src/services/contracts/backend.contracts.ts`](../src/services/contracts/backend.contracts.ts), which defines typed interfaces for:
- `AuthServiceContract`
- `FleetServiceContract`
- `VoiceAgentServiceContract`
- `ConversationServiceContract`
- `IncidentServiceContract`
- `ApprovalServiceContract`
- `WorkflowServiceContract`
- `AuditServiceContract`
- `SuperAdminServiceContract`

Every contract explicitly includes `workspaceId`, pagination parameters, and `idempotencyKey` fields on mutating operations (`submitDecision`, `suspendOrganization`).

## 2. Backend Security & Architectural Responsibilities

Phase 2 backend services **must** implement the guarantees simulated on the Phase 1 frontend:

1. **Authoritative Multi-Tenant RBAC & Row-Level Isolation**: Re-validate JWT/session claims, `workspaceId` scoping, and `PermissionId` / `PlatformPermissionId` checks on every API endpoint.
2. **Immutable WORM Audit Log Storage**: Enforce cryptographic hash-chaining (`previousEventHash`, `eventHash`), append-only PostgreSQL rules (`REVOKE UPDATE, DELETE`), and server-side PII/secret redaction prior to storage.
3. **Approval != Execution Guarantee**: Persist human authorization transitions distinctly from asynchronous worker execution, preventing self-approval on sensitive recovery actions.
4. **Live Telephony, ASR/LLM/TTS & MCP Execution**: Connect real SIP/WebRTC voice transport, credential vaults (never frontend env vars), and outbound webhook retry queues with HMAC signature verification.
5. **Real Payment & Usage Metering**: Replace mock invoice previews in `src/stores/billing.store.ts` and `useSuperAdminStore` with authoritative ledger metering.
