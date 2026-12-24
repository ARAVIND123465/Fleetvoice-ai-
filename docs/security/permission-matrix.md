# Default Role-Permission Matrix

| Role | Scope Summary |
|------|---------------|
| `organization-owner` | All 63 organization permissions (including `organization.archive` & `billing.manage`) |
| `company-admin` | All permissions except `organization.archive` and `billing.manage` |
| `fleet-manager` | Drivers, vehicles, shipments, incidents, `agents.read`/`test`, `calls.read`, approvals, `analytics.read` |
| `dispatcher` | `drivers.read`, `vehicles.read`, shipments read/update, calls read/initiate/end, incidents, approvals |
| `operations-executive` | Shipments read/update, incidents read/update, workflows read/execute, `approvals.read` |
| `analyst` | `dashboard.read`, `analytics.read`/`export`, `shipments.read`, `incidents.read` |
| `viewer` | Read-only `dashboard.read`, `shipments.read`, `incidents.read` |

Source of truth: `backend/app/core/rbac.py`.
