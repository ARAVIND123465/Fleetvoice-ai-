import type {
  PermissionCategory,
  PermissionDefinition,
  PermissionId,
} from '@/types/permission.types';
import type { OrganizationRole } from '@/types/workspace.types';

/**
 * NOTE: Frontend route permissions are presentation controls only.
 * Real authorization and tenant isolation MUST be enforced by the backend API
 * in a later phase. Platform Super Admin routes remain strictly separated from
 * organization-level workspace navigation.
 */
export const PERMISSION_REGISTRY: ReadonlyArray<PermissionDefinition> = [
  // Organization
  {
    id: 'organization.view',
    category: 'Organization',
    label: 'View Organization Profile',
    description: 'Inspect organization profile, branches, and workspace preferences.',
    isSensitive: false,
  },
  {
    id: 'organization.update',
    category: 'Organization',
    label: 'Update Organization Settings',
    description:
      'Edit organization details, workspace preferences, Voice AI defaults, and departments.',
    isSensitive: true,
    dependencies: ['organization.view'],
  },
  // Team
  {
    id: 'team.view',
    category: 'Team',
    label: 'View Team Directory',
    description: 'Inspect active members, pending invitations, and department rosters.',
    isSensitive: false,
  },
  {
    id: 'team.invite',
    category: 'Team',
    label: 'Invite Team Members',
    description: 'Send simulated workspace invitations and resend or preview invite links.',
    isSensitive: true,
    dependencies: ['team.view'],
  },
  {
    id: 'team.update',
    category: 'Team',
    label: 'Update Team Members',
    description: 'Edit member department, branch assignment, and operational scope.',
    isSensitive: true,
    dependencies: ['team.view'],
  },
  {
    id: 'team.suspend',
    category: 'Team',
    label: 'Suspend / Reactivate Members',
    description: 'Suspend or reactivate non-owner member accounts cleanly.',
    isSensitive: true,
    dependencies: ['team.view'],
  },
  {
    id: 'team.remove',
    category: 'Team',
    label: 'Remove Members or Revoke Invites',
    description: 'Remove members (subject to last-owner protection) or revoke pending invitations.',
    isSensitive: true,
    dependencies: ['team.view'],
  },
  // Roles
  {
    id: 'roles.view',
    category: 'Roles',
    label: 'View Roles & Permission Matrix',
    description: 'Inspect predefined system roles and custom organization roles.',
    isSensitive: false,
  },
  {
    id: 'roles.create',
    category: 'Roles',
    label: 'Create Custom Roles',
    description: 'Define new organization custom roles from the centralized registry.',
    isSensitive: true,
    dependencies: ['roles.view'],
  },
  {
    id: 'roles.update',
    category: 'Roles',
    label: 'Edit Custom Roles',
    description: 'Update permissions and scope restrictions on organization-defined roles.',
    isSensitive: true,
    dependencies: ['roles.view'],
  },
  {
    id: 'roles.assign',
    category: 'Roles',
    label: 'Assign Member Roles',
    description: 'Change member roles within authorized delegation boundaries.',
    isSensitive: true,
    dependencies: ['roles.view', 'team.view'],
  },
  {
    id: 'roles.delete',
    category: 'Roles',
    label: 'Delete Unused Custom Roles',
    description: 'Remove unassigned custom roles; protected system roles remain immutable.',
    isSensitive: true,
    dependencies: ['roles.view'],
  },
  // Fleet
  {
    id: 'fleet.view',
    category: 'Fleet',
    label: 'View Fleet & Vehicles',
    description: 'Inspect vehicles, maintenance status, and location corridors.',
    isSensitive: false,
  },
  {
    id: 'fleet.create',
    category: 'Fleet',
    label: 'Add Vehicles',
    description: 'Register new simulated vehicles inside workspace inventory.',
    isSensitive: false,
    dependencies: ['fleet.view'],
  },
  {
    id: 'fleet.update',
    category: 'Fleet',
    label: 'Update Vehicles',
    description: 'Update vehicle specs, service records, and document metadata.',
    isSensitive: false,
    dependencies: ['fleet.view'],
  },
  {
    id: 'fleet.assign',
    category: 'Fleet',
    label: 'Assign Vehicles & Branches',
    description: 'Assign drivers or branches to corridor vehicles.',
    isSensitive: false,
    dependencies: ['fleet.view'],
  },
  {
    id: 'fleet.archive',
    category: 'Fleet',
    label: 'Archive Vehicles',
    description: 'Archive inactive vehicles without active shipments.',
    isSensitive: true,
    dependencies: ['fleet.view'],
  },
  // Drivers
  {
    id: 'drivers.view',
    category: 'Drivers',
    label: 'View Drivers',
    description: 'Inspect driver availability, languages, and corridor check-ins.',
    isSensitive: false,
  },
  {
    id: 'drivers.create',
    category: 'Drivers',
    label: 'Add Drivers',
    description: 'Onboard driver profiles cleanly into workspace roster.',
    isSensitive: false,
    dependencies: ['drivers.view'],
  },
  {
    id: 'drivers.update',
    category: 'Drivers',
    label: 'Update Driver Records',
    description: 'Update driver availability status, regions, and contact labels.',
    isSensitive: false,
    dependencies: ['drivers.view'],
  },
  {
    id: 'drivers.assign',
    category: 'Drivers',
    label: 'Assign Drivers to Vehicles & Trips',
    description: 'Link drivers with active corridor trips.',
    isSensitive: false,
    dependencies: ['drivers.view'],
  },
  // Shipments
  {
    id: 'shipments.view',
    category: 'Shipments',
    label: 'View Shipments & Trips',
    description: 'Monitor shipments, ETAs, delivery status, and customer corridors.',
    isSensitive: false,
  },
  {
    id: 'shipments.create',
    category: 'Shipments',
    label: 'Create Shipments',
    description: 'Create or import demonstration shipments.',
    isSensitive: false,
    dependencies: ['shipments.view'],
  },
  {
    id: 'shipments.update',
    category: 'Shipments',
    label: 'Update Shipments & ETAs',
    description: 'Adjust corridor status, ETAs, or delivery confirmation metadata.',
    isSensitive: false,
    dependencies: ['shipments.view'],
  },
  {
    id: 'shipments.assign',
    category: 'Shipments',
    label: 'Assign Vehicles to Shipments',
    description: 'Dispatch or reassign vehicles across active shipments.',
    isSensitive: true,
    dependencies: ['shipments.view', 'fleet.view'],
  },
  // Voice AI
  {
    id: 'voice_agents.view',
    category: 'Voice AI',
    label: 'View Voice Agents',
    description: 'Inspect configured multilingual Voice AI agents.',
    isSensitive: false,
  },
  {
    id: 'voice_agents.create',
    category: 'Voice AI',
    label: 'Create Voice Agents',
    description: 'Create draft voice agents from blueprints or scratch.',
    isSensitive: false,
    dependencies: ['voice_agents.view'],
  },
  {
    id: 'voice_agents.update',
    category: 'Voice AI',
    label: 'Update Draft Agents',
    description: 'Modify prompt instructions, languages, and tool rules.',
    isSensitive: false,
    dependencies: ['voice_agents.view'],
  },
  {
    id: 'voice_agents.test',
    category: 'Voice AI',
    label: 'Run Simulated Call Tests',
    description: 'Execute simulated multi-turn Voice AI scenarios.',
    isSensitive: false,
    dependencies: ['voice_agents.view'],
  },
  {
    id: 'voice_agents.publish',
    category: 'Voice AI',
    label: 'Publish Voice Agents',
    description: 'Promote tested agent configurations to active simulation status.',
    isSensitive: true,
    requiresApprovalNote: true,
    dependencies: ['voice_agents.view', 'voice_agents.update', 'voice_agents.test'],
  },
  {
    id: 'voice_agents.pause',
    category: 'Voice AI',
    label: 'Pause Active Voice Agents',
    description: 'Pause live-simulated voice agents cleanly.',
    isSensitive: true,
    dependencies: ['voice_agents.view'],
  },
  // Conversations
  {
    id: 'conversations.view',
    category: 'Conversations',
    label: 'View Call Logs & Transcripts',
    description: 'Inspect simulated transcripts and outcomes.',
    isSensitive: false,
  },
  {
    id: 'conversations.review',
    category: 'Conversations',
    label: 'Submit Quality Reviews',
    description: 'Record supervisor QA flags and notes on conversations.',
    isSensitive: false,
    dependencies: ['conversations.view'],
  },
  {
    id: 'conversations.takeover',
    category: 'Conversations',
    label: 'Request Human Call Takeover',
    description: 'Escalate live simulated call sessions to a dispatcher.',
    isSensitive: true,
    dependencies: ['conversations.view'],
  },
  {
    id: 'conversations.recordings.view',
    category: 'Conversations',
    label: 'Inspect Simulated Recording Previews',
    description: 'Access masked audio waveform and transcript playback.',
    isSensitive: true,
    dependencies: ['conversations.view'],
  },
  // Incidents
  {
    id: 'incidents.view',
    category: 'Incidents',
    label: 'View Incidents & Playbooks',
    description: 'Monitor breakdowns, delays, and exception lifecycles.',
    isSensitive: false,
  },
  {
    id: 'incidents.create',
    category: 'Incidents',
    label: 'Report Incidents',
    description: 'Log operational exceptions cleanly.',
    isSensitive: false,
    dependencies: ['incidents.view'],
  },
  {
    id: 'incidents.update',
    category: 'Incidents',
    label: 'Update Incident Status',
    description: 'Update investigation notes and recovery plans.',
    isSensitive: false,
    dependencies: ['incidents.view'],
  },
  {
    id: 'incidents.assign',
    category: 'Incidents',
    label: 'Assign Incident Operators',
    description: 'Reassign incident owners across regional dispatchers.',
    isSensitive: true,
    dependencies: ['incidents.view'],
  },
  {
    id: 'incidents.resolve',
    category: 'Incidents',
    label: 'Resolve & Close Incidents',
    description: 'Verify closure checklist and close operational exceptions.',
    isSensitive: true,
    dependencies: ['incidents.view', 'incidents.update'],
  },
  // Approvals
  {
    id: 'approvals.view',
    category: 'Approvals',
    label: 'View Approval Queue',
    description: 'Inspect pending operational approvals and audit history.',
    isSensitive: false,
  },
  {
    id: 'approvals.request',
    category: 'Approvals',
    label: 'Submit Approval Requests',
    description: 'Queue replacement truck or expense recovery proposals.',
    isSensitive: false,
    dependencies: ['approvals.view'],
  },
  {
    id: 'approvals.decide',
    category: 'Approvals',
    label: 'Approve / Reject Sensitive Actions',
    description: 'Authorize high-impact logistics actions (cannot self-approve).',
    isSensitive: true,
    requiresApprovalNote: true,
    dependencies: ['approvals.view'],
  },
  // Workflows
  {
    id: 'workflows.view',
    category: 'Workflows',
    label: 'View Automation Workflows',
    description: 'Inspect no-code visual workflows and executions.',
    isSensitive: false,
  },
  {
    id: 'workflows.create',
    category: 'Workflows',
    label: 'Create Draft Workflows',
    description: 'Build workflows from templates or blank canvases.',
    isSensitive: false,
    dependencies: ['workflows.view'],
  },
  {
    id: 'workflows.update',
    category: 'Workflows',
    label: 'Edit Workflows',
    description: 'Modify triggers, conditional nodes, and tool mappings.',
    isSensitive: false,
    dependencies: ['workflows.view'],
  },
  {
    id: 'workflows.test',
    category: 'Workflows',
    label: 'Simulate Workflow Runs',
    description: 'Run step-by-step mock executions cleanly.',
    isSensitive: false,
    dependencies: ['workflows.view'],
  },
  {
    id: 'workflows.publish',
    category: 'Workflows',
    label: 'Publish Automation Workflows',
    description: 'Activate workflow versions inside workspace simulation.',
    isSensitive: true,
    requiresApprovalNote: true,
    dependencies: ['workflows.view', 'workflows.update', 'workflows.test'],
  },
  // Knowledge Base
  {
    id: 'knowledge.view',
    category: 'Knowledge Base',
    label: 'View Knowledge Collections',
    description: 'Browse SOP documents and simulated chunk retrieval.',
    isSensitive: false,
  },
  {
    id: 'knowledge.create',
    category: 'Knowledge Base',
    label: 'Create Collections & Upload Metadata',
    description: 'Add SOP metadata cleanly.',
    isSensitive: false,
    dependencies: ['knowledge.view'],
  },
  {
    id: 'knowledge.update',
    category: 'Knowledge Base',
    label: 'Edit Document Drafts',
    description: 'Modify draft chunks and language metadata.',
    isSensitive: false,
    dependencies: ['knowledge.view'],
  },
  {
    id: 'knowledge.review',
    category: 'Knowledge Base',
    label: 'Review Policy Documents',
    description: 'Perform governance checks prior to publication.',
    isSensitive: true,
    dependencies: ['knowledge.view'],
  },
  {
    id: 'knowledge.publish',
    category: 'Knowledge Base',
    label: 'Publish Official Knowledge',
    description: 'Promote reviewed SOPs to Voice AI RAG sources.',
    isSensitive: true,
    dependencies: ['knowledge.view', 'knowledge.review'],
  },
  // Integrations
  {
    id: 'integrations.view',
    category: 'Integrations',
    label: 'View Integrations & MCP Catalog',
    description: 'Inspect planned connectors, API specs, and webhook logs.',
    isSensitive: false,
  },
  {
    id: 'integrations.configure',
    category: 'Integrations',
    label: 'Configure Simulated Connections',
    description: 'Edit placeholder endpoint URLs and field mappings.',
    isSensitive: true,
    dependencies: ['integrations.view'],
  },
  {
    id: 'integrations.manage_permissions',
    category: 'Integrations',
    label: 'Manage Agent Tool & MCP Scopes',
    description: 'Restrict read/write integration capabilities and approvals.',
    isSensitive: true,
    requiresApprovalNote: true,
    dependencies: ['integrations.view', 'integrations.configure'],
  },
  {
    id: 'integrations.disconnect',
    category: 'Integrations',
    label: 'Disconnect Integrations',
    description: 'Disable simulated connector configurations.',
    isSensitive: true,
    dependencies: ['integrations.view'],
  },
  // Analytics
  {
    id: 'analytics.view',
    category: 'Analytics',
    label: 'View Analytics & Predictions',
    description: 'Inspect fleet KPIs, delivery risks, and saved reports.',
    isSensitive: false,
  },
  {
    id: 'analytics.export',
    category: 'Analytics',
    label: 'Export Operational Reports',
    description: 'Generate formula-safe CSV/JSON analytics exports.',
    isSensitive: true,
    dependencies: ['analytics.view'],
  },
  // Billing
  {
    id: 'billing.view',
    category: 'Billing',
    label: 'View Subscription & Usage',
    description: 'Inspect plan tier entitlements and metered consumption.',
    isSensitive: false,
  },
  {
    id: 'billing.manage',
    category: 'Billing',
    label: 'Manage Plans, Budgets & Payment Labels',
    description: 'Change simulated plan tiers, alerts, and masked payment previews.',
    isSensitive: true,
    dependencies: ['billing.view'],
  },
  {
    id: 'billing.invoices.view',
    category: 'Billing',
    label: 'View Demonstration Invoices',
    description: 'Inspect historical demonstration billing statements.',
    isSensitive: false,
    dependencies: ['billing.view'],
  },
  {
    id: 'billing.export',
    category: 'Billing',
    label: 'Export Billing CSV Statements',
    description: 'Export formula-safe demonstration billing records.',
    isSensitive: true,
    dependencies: ['billing.invoices.view'],
  },
  // Audit
  {
    id: 'audit.view',
    category: 'Audit',
    label: 'View Audit & Admin Activity Events',
    description: 'Inspect redacted change history across organization entities.',
    isSensitive: false,
  },
  {
    id: 'audit.export',
    category: 'Audit',
    label: 'Export Audit Trail Previews',
    description: 'Export sanitized demonstration event logs.',
    isSensitive: true,
    dependencies: ['audit.view'],
  },
  {
    id: 'audit.security.view',
    category: 'Audit',
    label: 'View Security Activity Events',
    description: 'Inspect failed logins, permission denials, and unauthorized route attempts.',
    isSensitive: true,
    dependencies: ['audit.view'],
  },
  {
    id: 'audit.review',
    category: 'Audit',
    label: 'Append Audit Review Notes',
    description: 'Attach separate review notes without altering historical event payloads.',
    isSensitive: false,
    dependencies: ['audit.view'],
  },
  {
    id: 'audit.governance.manage',
    category: 'Audit',
    label: 'Manage Audit Governance Previews',
    description: 'Configure retention, redaction, and export restriction preferences.',
    isSensitive: true,
    requiresApprovalNote: true,
    dependencies: ['audit.view', 'security.view'],
  },
  // Security
  {
    id: 'security.view',
    category: 'Security',
    label: 'View Security Center & Governance',
    description: 'Inspect MFA, SSO, password policy, and retention status.',
    isSensitive: false,
  },
  {
    id: 'security.manage',
    category: 'Security',
    label: 'Manage Security & Retention Preferences',
    description: 'Configure password, MFA, SSO, approval policies, and retention previews.',
    isSensitive: true,
    requiresApprovalNote: true,
    dependencies: ['security.view'],
  },
];

export const PERMISSION_IDS: ReadonlyArray<PermissionId> = PERMISSION_REGISTRY.map((p) => p.id);

export const PERMISSION_CATEGORIES: ReadonlyArray<PermissionCategory> = [
  'Organization',
  'Team',
  'Roles',
  'Fleet',
  'Drivers',
  'Shipments',
  'Voice AI',
  'Conversations',
  'Incidents',
  'Approvals',
  'Workflows',
  'Knowledge Base',
  'Integrations',
  'Analytics',
  'Billing',
  'Audit',
  'Security',
];

export const ORG_ROLES: ReadonlyArray<OrganizationRole> = [
  'Organization Owner',
  'Organization Admin',
  'Operations Manager',
  'Fleet Manager',
  'Dispatcher',
  'Analyst',
  'Viewer',
];

const ALL_ORG_ROLES: ReadonlyArray<OrganizationRole> = [...ORG_ROLES];

const ADMIN_ROLES: ReadonlyArray<OrganizationRole> = ['Organization Owner', 'Organization Admin'];

const OPERATIONS_MANAGERS: ReadonlyArray<OrganizationRole> = [
  'Organization Owner',
  'Organization Admin',
  'Operations Manager',
];

const DISPATCH_ROLES: ReadonlyArray<OrganizationRole> = [
  'Organization Owner',
  'Organization Admin',
  'Operations Manager',
  'Fleet Manager',
  'Dispatcher',
];

const ANALYTICS_ROLES: ReadonlyArray<OrganizationRole> = [
  'Organization Owner',
  'Organization Admin',
  'Operations Manager',
  'Fleet Manager',
  'Analyst',
];

export const ROUTE_PERMISSIONS: Readonly<Record<string, ReadonlyArray<OrganizationRole>>> = {
  '/app/dashboard': ALL_ORG_ROLES,
  '/app/voice-agents': OPERATIONS_MANAGERS,
  '/app/live-calls': DISPATCH_ROLES,
  '/app/conversations': ALL_ORG_ROLES,
  '/app/fleet': DISPATCH_ROLES,
  '/app/drivers': DISPATCH_ROLES,
  '/app/shipments': ALL_ORG_ROLES,
  '/app/trips': DISPATCH_ROLES,
  '/app/customers': ALL_ORG_ROLES,
  '/app/warehouses': ALL_ORG_ROLES,
  '/app/tracking': ALL_ORG_ROLES,
  '/app/incidents': DISPATCH_ROLES,
  '/app/workflows': OPERATIONS_MANAGERS,
  '/app/knowledge-base': OPERATIONS_MANAGERS,
  '/app/approvals': DISPATCH_ROLES,
  '/app/analytics': ANALYTICS_ROLES,
  '/app/predictions': ANALYTICS_ROLES,
  '/app/integrations': ADMIN_ROLES,
  '/app/team': ADMIN_ROLES,
  '/app/billing': ADMIN_ROLES,
  '/app/audit-logs': ADMIN_ROLES,
  '/app/settings': ADMIN_ROLES,
  '/app/profile': ALL_ORG_ROLES,
  '/app/notifications': ALL_ORG_ROLES,
};

export function canRoleAccessRoute(role: OrganizationRole, path: string): boolean {
  if (path.startsWith('/app/voice-agents')) {
    return ROUTE_PERMISSIONS['/app/voice-agents'].includes(role);
  }
  if (path.startsWith('/app/live-calls')) {
    return ROUTE_PERMISSIONS['/app/live-calls'].includes(role);
  }
  if (path.startsWith('/app/conversations')) {
    return ROUTE_PERMISSIONS['/app/conversations'].includes(role);
  }
  if (path.startsWith('/app/fleet')) {
    return ROUTE_PERMISSIONS['/app/fleet'].includes(role);
  }
  if (path.startsWith('/app/drivers')) {
    return ROUTE_PERMISSIONS['/app/drivers'].includes(role);
  }
  if (path.startsWith('/app/shipments')) {
    return ROUTE_PERMISSIONS['/app/shipments'].includes(role);
  }
  if (path.startsWith('/app/trips')) {
    return ROUTE_PERMISSIONS['/app/trips'].includes(role);
  }
  if (path.startsWith('/app/customers')) {
    return ROUTE_PERMISSIONS['/app/customers'].includes(role);
  }
  if (path.startsWith('/app/warehouses')) {
    return ROUTE_PERMISSIONS['/app/warehouses'].includes(role);
  }
  if (path.startsWith('/app/tracking')) {
    return ROUTE_PERMISSIONS['/app/tracking'].includes(role);
  }
  if (path.startsWith('/app/incidents')) {
    return ROUTE_PERMISSIONS['/app/incidents'].includes(role);
  }
  if (path.startsWith('/app/approvals')) {
    return ROUTE_PERMISSIONS['/app/approvals'].includes(role);
  }
  if (path.startsWith('/app/workflows')) {
    return ROUTE_PERMISSIONS['/app/workflows'].includes(role);
  }
  if (path.startsWith('/app/knowledge-base')) {
    return ROUTE_PERMISSIONS['/app/knowledge-base'].includes(role);
  }
  if (path.startsWith('/app/analytics')) {
    return ROUTE_PERMISSIONS['/app/analytics'].includes(role);
  }
  if (path.startsWith('/app/predictions')) {
    return ROUTE_PERMISSIONS['/app/predictions'].includes(role);
  }
  if (path.startsWith('/app/integrations')) {
    return ROUTE_PERMISSIONS['/app/integrations'].includes(role);
  }
  if (path.startsWith('/app/billing')) {
    return ROUTE_PERMISSIONS['/app/billing'].includes(role);
  }
  if (path.startsWith('/app/team')) {
    return ROUTE_PERMISSIONS['/app/team'].includes(role);
  }
  if (path.startsWith('/app/settings')) {
    return ROUTE_PERMISSIONS['/app/settings'].includes(role);
  }
  if (path.startsWith('/app/profile')) {
    return ROUTE_PERMISSIONS['/app/profile'].includes(role);
  }
  if (path.startsWith('/app/audit-logs')) {
    return ROUTE_PERMISSIONS['/app/audit-logs'].includes(role);
  }
  const allowed = ROUTE_PERMISSIONS[path];
  if (!allowed) return true;
  return allowed.includes(role);
}
