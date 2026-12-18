# Complete Route Inventory

FleetVoice AI declares **224 `<Route>` definitions** across `src/App.tsx`:

## 1. Public & Authentication (`PublicLayout`)
- `/` — Landing page (Hero 3D/typewriter, Workflow, Live Call, Insights, Interactive Map, Savings Calculator, Pricing, FAQ, CTA)
- `/product`, `/product/voice-agents`, `/product/fleet-intelligence`, `/product/exception-management`, `/product/automation`, `/product/conversations`
- `/solutions`, `/integrations`, `/pricing`, `/demo`, `/login`, `/workspace-preview`, `*` (404 fallback)

## 2. Multi-Step Company Onboarding (`OnboardingLayout`)
- `/onboarding` (redirects cleanly to earliest incomplete step)
- `/onboarding/company`, `/onboarding/fleet`, `/onboarding/voice-ai`, `/onboarding/team`, `/onboarding/integrations`, `/onboarding/review`, `/onboarding/success`

## 3. Customer Operations Workspace (`AppLayout`)
- `/app` -> `/app/dashboard` (AI Operations Control Tower)
- **Voice AI & Conversations**: `/app/voice-agents`, `/templates`, `/create`, `/:agentId`, `/:agentId/test`, `/:agentId/versions`, `/:agentId/analytics`; `/app/live-calls`, `/:callId`; `/app/conversations`, `/analytics`, `/quality-review`, `/campaigns`, `/:conversationId`
- **Logistics & Fleet**: `/app/fleet` (`/create`, `/maintenance`, `/assignments`, `/documents`, `/analytics`, `/:vehicleId`, `/:vehicleId/edit`); `/app/drivers` (`/create`, `/availability`, `/check-ins`, `/documents`, `/:driverId`, `/:driverId/edit`); `/app/shipments` (`/create`, `/import`, `/analytics`, `/:shipmentId`, `/edit`, `/timeline`, `/delivery`); `/app/trips` (`/create`, `/:tripId`, `/:tripId/edit`); `/app/customers` (`/:customerId`); `/app/warehouses` (`/:warehouseId`)
- **Location & Exceptions**: `/app/tracking` (`/vehicles/:vehicleId`, `/routes`, `/geofences`, `/geofences/create`, `/geofences/:geofenceId`, `/history`, `/playback/:tripId`, `/alerts`, `/warehouses`, `/analytics`); `/app/incidents` (`/create`, `/escalations`, `/playbooks`, `/analytics`, `/:incidentId`, `/edit`, `/recovery`, `/timeline`); `/app/approvals` (`/:approvalId`)
- **Workflows, RAG & Connectors**: `/app/workflows` (`/create`, `/templates`, `/executions`, `/executions/:executionId`, `/analytics`, `/:workflowId/{editor,settings,versions,executions}`); `/app/knowledge-base` (`/create`, `/upload`, `/playground`, `/analytics`, `/:knowledgeBaseId/{documents,settings,agents}`, `/documents/:documentId/{chunks,versions}`); `/app/integrations` (`/marketplace`, `/connected`, `/custom`, `/api`, `/webhooks`, `/mcp`, `/logs`, `/analytics`, dynamic detail routes)
- **Analytics, Billing, Team & Audit Governance**: `/app/analytics/*`, `/app/predictions/*`, `/app/billing/*`, `/app/team/*`, `/app/settings/*`, `/app/profile/*`, `/app/notifications`, `/app/audit-logs` (`/:eventId`, `/security`, `/voice-agents`, `/workflows`, `/integrations`, `/approvals`, `/data-access`, `/governance`, `/exports`)

## 4. Platform Super Admin Portal (`SuperAdminLayout`, Strictly Isolated)
- `/superadmin/login` (isolated operator login)
- `/superadmin` -> `/superadmin/dashboard`
- `/superadmin/organizations`, `/superadmin/organizations/:organizationId`
- `/superadmin/users`, `/superadmin/users/:userId`
- `/superadmin/subscriptions`, `/superadmin/plans`, `/superadmin/billing`, `/superadmin/usage`
- `/superadmin/voice-ai`, `/superadmin/workflows`, `/superadmin/integrations`, `/superadmin/models`
- `/superadmin/support`, `/superadmin/support/:ticketId`
- `/superadmin/system-health`, `/superadmin/incidents`, `/superadmin/feature-flags`, `/superadmin/announcements`, `/superadmin/audit-logs`, `/superadmin/security`, `/superadmin/settings`
