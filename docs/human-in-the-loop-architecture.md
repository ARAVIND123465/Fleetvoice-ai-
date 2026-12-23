# Human-in-the-Loop Approval Architecture

FleetVoice AI separates **AI planning** from **operational execution** using a deterministic Human-in-the-Loop (HITL) approval subsystem located in `backend/app/ai/approvals/`.

```mermaid
flowchart LR
  Agent["LangGraph Agent Node"] --> Policy["Approval Policy Engine"]
  Policy -->|"Read-only"| ReadOnly["Authorized Lookup"]
  Policy -->|"High-impact / Unknown"| Req["Idempotent ApprovalRequest"]
  Req --> Interrupt["LangGraph interrupt()"]
  Interrupt --> Queue["GET /api/v1/approvals"]
  Queue --> Reviewer["Dev Reviewer (X-Reviewer-Token)"]
  Reviewer --> Decision{"APPROVE / REJECT / REVISION"}
  Decision -->|"APPROVE"| Guard["Fail-Closed Execution Guard"]
  Guard --> Sim["Controlled Simulated Adapter"]
  Sim --> Resume["Command(resume=...)"]
  Decision -->|"REJECT / REVISION"| Resume
  Resume --> Memory["UnifiedConversationMemoryManager"]
  Resume --> Audit["In-Memory Audit Trail"]
```

## Key Components
- `schemas.py` — Lifecycle states, reviewer roles, permissions, `ApprovalRequest`, `EscalationRecord`, `ApprovalAuditEvent`.
- `policies.py` — Deterministic policy matrix; unknown actions fail closed to human approval.
- `permissions.py` — Explicit role-permission matrix and short-lived HMAC development reviewer tokens (disabled in production).
- `validator.py` — SHA-256 action fingerprinting, transition matrix, and version checks.
- `execution_guard.py` — Fail-closed pre-execution check enforcing simulation mode, expiration, fingerprint, permission, and idempotency.
- `repository.py` — Thread-safe bounded in-memory store with per-approval locks.
- `manager.py` & `service.py` — Unified orchestrator and FastAPI service layer.

## Simulation & Persistence Boundaries
- All executions remain strictly in **simulation mode** (`APPROVAL_EXTERNAL_EXECUTION_ENABLED=false`).
- In-memory repositories, audit logs, notifications, and LangGraph `InMemorySaver` checkpoints are volatile and lost on backend restart.
