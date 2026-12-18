import type {
  PlatformAdminSession,
  PlatformPermissionId,
  PlatformRole,
} from '@/types/superAdmin.types';

const ALL_PLATFORM_PERMISSIONS: ReadonlyArray<PlatformPermissionId> = [
  'platform.dashboard.view',
  'platform.orgs.view',
  'platform.orgs.manage',
  'platform.orgs.suspend',
  'platform.users.view',
  'platform.users.manage',
  'platform.subscriptions.view',
  'platform.subscriptions.manage',
  'platform.plans.manage',
  'platform.billing.view',
  'platform.billing.manage',
  'platform.usage.view',
  'platform.voice_ai.view',
  'platform.workflows.view',
  'platform.integrations.view',
  'platform.integrations.manage',
  'platform.models.view',
  'platform.models.manage',
  'platform.support.view',
  'platform.support.manage',
  'platform.health.view',
  'platform.incidents.view',
  'platform.incidents.manage',
  'platform.feature_flags.manage',
  'platform.announcements.manage',
  'platform.audit.view',
  'platform.security.view',
  'platform.settings.manage',
];

export const PLATFORM_ROLE_PERMISSIONS: Record<PlatformRole, ReadonlySet<PlatformPermissionId>> = {
  'Platform Super Admin': new Set(ALL_PLATFORM_PERMISSIONS),
  'Platform Operations Admin': new Set([
    'platform.dashboard.view',
    'platform.orgs.view',
    'platform.orgs.manage',
    'platform.orgs.suspend',
    'platform.users.view',
    'platform.usage.view',
    'platform.voice_ai.view',
    'platform.workflows.view',
    'platform.integrations.view',
    'platform.integrations.manage',
    'platform.models.view',
    'platform.models.manage',
    'platform.support.view',
    'platform.health.view',
    'platform.incidents.view',
    'platform.incidents.manage',
    'platform.feature_flags.manage',
    'platform.announcements.manage',
    'platform.audit.view',
  ]),
  'Billing Operations Admin': new Set([
    'platform.dashboard.view',
    'platform.orgs.view',
    'platform.subscriptions.view',
    'platform.subscriptions.manage',
    'platform.plans.manage',
    'platform.billing.view',
    'platform.billing.manage',
    'platform.usage.view',
    'platform.audit.view',
  ]),
  'Support Engineer': new Set([
    'platform.dashboard.view',
    'platform.orgs.view',
    'platform.users.view',
    'platform.users.manage',
    'platform.support.view',
    'platform.support.manage',
    'platform.health.view',
    'platform.incidents.view',
    'platform.integrations.view',
  ]),
  'Trust & Safety Reviewer': new Set([
    'platform.dashboard.view',
    'platform.orgs.view',
    'platform.orgs.suspend',
    'platform.users.view',
    'platform.incidents.view',
    'platform.audit.view',
    'platform.security.view',
  ]),
  'Read-Only Platform Analyst': new Set([
    'platform.dashboard.view',
    'platform.orgs.view',
    'platform.users.view',
    'platform.subscriptions.view',
    'platform.billing.view',
    'platform.usage.view',
    'platform.voice_ai.view',
    'platform.workflows.view',
    'platform.integrations.view',
    'platform.models.view',
    'platform.support.view',
    'platform.health.view',
    'platform.incidents.view',
    'platform.audit.view',
  ]),
};

export const DEMO_PLATFORM_OPERATORS: ReadonlyArray<PlatformAdminSession> = [
  {
    id: 'PLAT-ADM-01',
    name: 'Meera Krishnan',
    email: 'meera.krishnan@platform.fleetvoice-demo.example',
    role: 'Platform Super Admin',
    initials: 'MK',
  },
  {
    id: 'PLAT-ADM-02',
    name: 'Rohan Subramanian',
    email: 'rohan.ops@platform.fleetvoice-demo.example',
    role: 'Platform Operations Admin',
    initials: 'RS',
  },
  {
    id: 'PLAT-ADM-03',
    name: 'Kavya Nair',
    email: 'kavya.billing@platform.fleetvoice-demo.example',
    role: 'Billing Operations Admin',
    initials: 'KN',
  },
  {
    id: 'PLAT-ADM-04',
    name: 'Devraj Kulkarni',
    email: 'devraj.support@platform.fleetvoice-demo.example',
    role: 'Support Engineer',
    initials: 'DK',
  },
  {
    id: 'PLAT-ADM-05',
    name: 'Ananya Deshmukh',
    email: 'ananya.analyst@platform.fleetvoice-demo.example',
    role: 'Read-Only Platform Analyst',
    initials: 'AD',
  },
];

export function hasPlatformPermission(
  role: PlatformRole,
  permission: PlatformPermissionId,
): boolean {
  return PLATFORM_ROLE_PERMISSIONS[role].has(permission);
}

export function canPlatformRoleAccessRoute(role: PlatformRole, pathname: string): boolean {
  if (pathname === '/superadmin/login') return true;
  if (pathname === '/superadmin/settings') {
    return hasPlatformPermission(role, 'platform.settings.manage');
  }
  if (pathname === '/superadmin/security') {
    return hasPlatformPermission(role, 'platform.security.view');
  }
  if (pathname === '/superadmin/feature-flags') {
    return hasPlatformPermission(role, 'platform.feature_flags.manage');
  }
  if (pathname === '/superadmin/announcements') {
    return hasPlatformPermission(role, 'platform.announcements.manage');
  }
  if (pathname === '/superadmin/plans') {
    return (
      hasPlatformPermission(role, 'platform.plans.manage') ||
      hasPlatformPermission(role, 'platform.subscriptions.view')
    );
  }
  if (pathname.startsWith('/superadmin/billing')) {
    return hasPlatformPermission(role, 'platform.billing.view');
  }
  if (pathname.startsWith('/superadmin/subscriptions')) {
    return hasPlatformPermission(role, 'platform.subscriptions.view');
  }
  if (pathname.startsWith('/superadmin/audit-logs')) {
    return hasPlatformPermission(role, 'platform.audit.view');
  }
  if (pathname.startsWith('/superadmin/support')) {
    return hasPlatformPermission(role, 'platform.support.view');
  }
  return hasPlatformPermission(role, 'platform.dashboard.view');
}
