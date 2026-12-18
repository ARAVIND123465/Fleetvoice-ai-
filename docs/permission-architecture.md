# Permission & Portal Isolation Architecture

FleetVoice AI separates authorization presentation checks cleanly into two independent layers.

## 1. Customer Workspace RBAC (`src/config/permissions.ts`, `src/config/defaultRoles.ts`)

- System-defined roles (`Organization Owner`, `Organization Admin`, `Operations Manager`, `Fleet Manager`, `Dispatcher`, `Analyst`, `Billing Administrator`, `Finance Viewer`, `Viewer`) evaluate granular permissions (`PermissionId`) including:
  - `audit.view`: Access `/app/audit-logs`, detail views, voice agent/workflow/integration/approval/data-access inspectors
  - `audit.export`: Trigger sanitized CSV audit exports
  - `audit.security.view`: Access `/app/audit-logs/security`
  - `audit.review`: Append separate non-mutating review notes (`AuditReviewNote`)
  - `audit.governance.manage`: Configure simulated retention and redaction preferences (`/app/audit-logs/governance`)
- Both `AppLayout` route navigation and inline `<PermissionGuard>` components enforce RBAC previews and block self-approval in Approval Center (`disallowSelfApproval`).

## 2. Platform Operator RBAC (`src/services/platformAuth.service.ts`)

- Six isolated platform roles (`Platform Super Admin`, `Platform Operations Admin`, `Billing Operations Admin`, `Support Engineer`, `Trust & Safety Reviewer`, `Read-Only Platform Analyst`) control access strictly within `/superadmin/*`.
- Least-privilege enforcement prevents `Support Engineer` from accessing `/superadmin/feature-flags` or suspending billing, and restricts `Read-Only Platform Analyst` strictly to `*.view` routes.
- Customer session authentication (`useAuthStore`) cannot unlock `/superadmin/*` (`useSuperAdminStore.isPlatformAuthenticated`).
- **Frontend Security Disclaimer:** Client-side permission guards control UI presentation only. Authoritative RBAC, tenant isolation, and cryptographically signed sessions must be enforced on the Phase 2 backend API.
