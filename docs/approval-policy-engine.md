# Approval Policy Engine

Implemented in `backend/app/ai/approvals/policies.py`.

## Deterministic Rules
- **Read-only actions** (`LOOKUP_SHIPMENT`, `LOOKUP_VEHICLE`, `LOOKUP_TRIP`, `LOOKUP_RECOVERY_OPTIONS`, `CALCULATE_ETA`) may execute without approval when authorized.
- **High-impact actions** always require approval:
  - `CREATE_INCIDENT` → `approvals.approve_recovery` (`incident_manager`)
  - `REQUEST_RECOVERY` → `approvals.approve_recovery` (`dispatcher`)
  - `REQUEST_REPLACEMENT_VEHICLE` → `approvals.approve_vehicle_assignment` (`fleet_operations_manager`)
  - `COORDINATE_CARGO_TRANSFER` → `approvals.approve_vehicle_assignment` (`fleet_operations_manager`, also requires `safety_confirmed=true`)
  - `UPDATE_ETA` → `approvals.approve_eta_update` (`dispatcher`)
  - `NOTIFY_DISPATCHER` / `NOTIFY_CUSTOMER` → `approvals.approve_communication` (`dispatcher`)
  - `APPROVE_EXPENDITURE` → `approvals.approve_expenditure` (`finance_approver`)
  - `ESCALATE_TO_HUMAN` → `approvals.escalate` (`incident_manager`)
  - `RESOLVE_INCIDENT` → `approvals.approve_incident_resolution` (`incident_manager`)
- **Unknown action types** fail closed to mandatory human review (`approvals.review`, `organization_admin`).
- LLM-generated flags cannot override policy evaluation.
