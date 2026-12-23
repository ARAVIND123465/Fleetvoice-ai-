# Approval Lifecycle

Implemented in `backend/app/ai/approvals/validator.py`.

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> PENDING
  CREATED --> CANCELLED
  CREATED --> INVALIDATED
  PENDING --> APPROVED
  PENDING --> REJECTED
  PENDING --> REVISION_REQUESTED
  PENDING --> EXPIRED
  PENDING --> CANCELLED
  PENDING --> INVALIDATED
  APPROVED --> EXECUTING
  APPROVED --> EXPIRED
  APPROVED --> CANCELLED
  APPROVED --> INVALIDATED
  EXECUTING --> EXECUTED
  EXECUTING --> EXECUTION_FAILED
  REJECTED --> [*]
  REVISION_REQUESTED --> [*]
  EXPIRED --> [*]
  CANCELLED --> [*]
  INVALIDATED --> [*]
  EXECUTED --> [*]
  EXECUTION_FAILED --> [*]
```

## Guarantees
- Invalid transitions raise `ApprovalConflictError` (`409`).
- Terminal states (`REJECTED`, `REVISION_REQUESTED`, `EXPIRED`, `CANCELLED`, `INVALIDATED`) can never execute.
- `APPROVED` is distinct from `EXECUTED`; approval alone is never reported as successful execution.
