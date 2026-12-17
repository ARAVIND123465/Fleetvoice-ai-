import type { OrganizationRole } from '@/types/workspace.types';

/**
 * NOTE: Frontend route permissions are presentation controls only.
 * Real authorization and tenant isolation MUST be enforced by the backend API
 * in a later phase. Platform Super Admin routes remain strictly separated from
 * organization-level workspace navigation.
 */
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
  const allowed = ROUTE_PERMISSIONS[path];
  if (!allowed) return true;
  return allowed.includes(role);
}
