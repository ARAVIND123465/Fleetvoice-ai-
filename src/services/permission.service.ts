import { PERMISSION_REGISTRY } from '@/config/permissions';
import type {
  EffectivePermissionEntry,
  EffectivePermissionResolution,
  PermissionId,
  ResourceAccessScope,
  ResourceAccessScopeType,
  RoleDefinition,
} from '@/types/permission.types';
import type { OrganizationMember } from '@/types/team.types';

const PERM_BY_ID = new Map(PERMISSION_REGISTRY.map((p) => [p.id, p]));

export function hasPermission(
  granted: ReadonlySet<PermissionId> | ReadonlyArray<PermissionId> | undefined | null,
  permissionId: PermissionId,
): boolean {
  if (!granted) return false;
  if (Array.isArray(granted)) return granted.includes(permissionId);
  return (granted as ReadonlySet<PermissionId>).has(permissionId);
}

export function hasAnyPermission(
  granted: ReadonlySet<PermissionId> | ReadonlyArray<PermissionId> | undefined | null,
  permissions: ReadonlyArray<PermissionId>,
): boolean {
  if (!granted || permissions.length === 0) return false;
  return permissions.some((p) => hasPermission(granted, p));
}

export function hasAllPermissions(
  granted: ReadonlySet<PermissionId> | ReadonlyArray<PermissionId> | undefined | null,
  permissions: ReadonlyArray<PermissionId>,
): boolean {
  if (!granted || permissions.length === 0) return false;
  return permissions.every((p) => hasPermission(granted, p));
}

export function canAccessResource(
  scope: {
    memberStatus?: string;
    scopeType: ResourceAccessScopeType;
    allowedRegions?: ReadonlyArray<string>;
    allowedBranchIds?: ReadonlyArray<string>;
    allowedDepartmentIds?: ReadonlyArray<string>;
    explicitResourceIds?: ReadonlyArray<string>;
  },
  resource: {
    region?: string;
    branchId?: string;
    departmentId?: string;
    resourceId?: string;
  },
): boolean {
  if (scope.memberStatus && scope.memberStatus !== 'Active') {
    return false;
  }

  switch (scope.scopeType) {
    case 'Organization-wide':
      return true;

    case 'Assigned region': {
      const regions = scope.allowedRegions ?? [];
      if (regions.includes('All Regions')) return true;
      if (!resource.region) return false;
      return regions.includes(resource.region);
    }

    case 'Assigned branch': {
      const branches = scope.allowedBranchIds ?? [];
      if (resource.branchId) return branches.includes(resource.branchId);
      // Fallback to allowedRegions mapped from branches if caller only carries region metadata
      const regions = scope.allowedRegions ?? [];
      if (resource.region && regions.length > 0) {
        return regions.includes('All Regions') || regions.includes(resource.region);
      }
      return false;
    }

    case 'Assigned department': {
      const depts = scope.allowedDepartmentIds ?? [];
      if (!resource.departmentId) return false;
      return depts.includes(resource.departmentId);
    }

    case 'Explicitly assigned resources': {
      const ids = scope.explicitResourceIds ?? [];
      if (!resource.resourceId) return false;
      return ids.includes(resource.resourceId);
    }

    default:
      return false;
  }
}

export function filterRecordsByAccessScope<T>(
  records: ReadonlyArray<T>,
  scope: Pick<
    ResourceAccessScope,
    | 'scopeType'
    | 'allowedRegions'
    | 'allowedBranchIds'
    | 'allowedDepartmentIds'
    | 'explicitResourceIds'
  > & { memberStatus?: string },
  extractor: (record: T) => {
    region?: string;
    branchId?: string;
    departmentId?: string;
    resourceId?: string;
  },
): T[] {
  return records.filter((item) => canAccessResource(scope, extractor(item)));
}

export interface PermissionDependencyWarning {
  permissionId: PermissionId;
  missingDependencies: PermissionId[];
}

export function validateRoleDependencies(
  selectedPermissions: ReadonlyArray<PermissionId>,
): PermissionDependencyWarning[] {
  const selectedSet = new Set(selectedPermissions);
  const warnings: PermissionDependencyWarning[] = [];

  for (const permId of selectedPermissions) {
    const def = PERM_BY_ID.get(permId);
    if (!def?.dependencies || def.dependencies.length === 0) continue;
    const missing = def.dependencies.filter((dep) => !selectedSet.has(dep));
    if (missing.length > 0) {
      warnings.push({ permissionId: permId, missingDependencies: missing });
    }
  }
  return warnings;
}

export function validateDelegationScope(
  granterAllowed: ReadonlySet<PermissionId> | ReadonlyArray<PermissionId>,
  requestedPermissions: ReadonlyArray<PermissionId>,
): { valid: boolean; unauthorizedPermissions: PermissionId[] } {
  const unauthorizedPermissions = requestedPermissions.filter(
    (perm) => !hasPermission(granterAllowed, perm),
  );
  return {
    valid: unauthorizedPermissions.length === 0,
    unauthorizedPermissions,
  };
}

const SCOPED_CATEGORIES = new Set([
  'Fleet',
  'Drivers',
  'Shipments',
  'Conversations',
  'Incidents',
  'Approvals',
  'Analytics',
]);

export function computeEffectivePermissions(params: {
  member: OrganizationMember;
  roles: ReadonlyArray<RoleDefinition>;
  extraRoleIds?: ReadonlyArray<string>;
}): EffectivePermissionResolution {
  const { member, roles, extraRoleIds = [] } = params;
  const targetRoleIds = Array.from(new Set([member.primaryRoleId, ...extraRoleIds]));
  const assignedRoles = roles.filter((r) => targetRoleIds.includes(r.id));

  const roleGrantMap = new Map<PermissionId, string[]>();
  if (member.status === 'Active') {
    for (const r of assignedRoles) {
      for (const perm of r.permissions) {
        const list = roleGrantMap.get(perm) ?? [];
        list.push(r.name);
        roleGrantMap.set(perm, list);
      }
    }
  }

  const allowedSet = new Set<PermissionId>(roleGrantMap.keys());
  const restrictedActions = new Set<string>();

  for (const r of assignedRoles) {
    r.sensitiveActionRestrictions.forEach((txt) => restrictedActions.add(txt));
  }

  if (member.status !== 'Active') {
    restrictedActions.add(
      `Account status is "${member.status}" — all permissions are denied until reactivated.`,
    );
  }
  if (member.scopeType !== 'Organization-wide') {
    restrictedActions.add(
      `Scoped via "${member.scopeType}" (${member.assignedRegions.join(', ') || 'Assigned branch/department'}).`,
    );
  }

  const entries: EffectivePermissionEntry[] = PERMISSION_REGISTRY.map((def) => {
    const sources = roleGrantMap.get(def.id);
    if (!sources || sources.length === 0) {
      return {
        permissionId: def.id,
        status: 'Not allowed',
        sourceLabel:
          member.status === 'Active'
            ? 'Not granted by assigned roles'
            : `Denied (${member.status})`,
      };
    }

    if (def.requiresApprovalNote) {
      return {
        permissionId: def.id,
        status: 'Approval required',
        sourceLabel: sources.join(' + '),
        restrictionReason:
          'Mandatory safety & separation-of-duties approval policy overrides unguarded execution.',
      };
    }

    if (member.scopeType !== 'Organization-wide' && SCOPED_CATEGORIES.has(def.category)) {
      return {
        permissionId: def.id,
        status: 'Restricted by scope',
        sourceLabel: sources.join(' + '),
        restrictionReason: `Scoped to ${member.scopeType}`,
      };
    }

    return {
      permissionId: def.id,
      status: 'Allowed',
      sourceLabel: sources.join(' + '),
    };
  });

  const isApprovalAuthority =
    member.status === 'Active' && assignedRoles.some((r) => r.isApprovalAuthority);

  return {
    memberId: member.id,
    memberName: member.fullName,
    roleIds: assignedRoles.map((r) => r.id),
    roleNames: assignedRoles.map((r) => r.name),
    entries,
    allowedSet,
    scopeSummary: `${member.scopeType} (${member.assignedRegions.join(', ') || member.primaryBranchId})`,
    approvalAuthoritySummary: isApprovalAuthority
      ? 'Authorized for assigned categories (self-approval forbidden)'
      : 'Cannot authorize operational approvals',
    restrictedActions: Array.from(restrictedActions),
    safetyPrecedenceNotice:
      'Mandatory safety guardrails, separation-of-duties policies, and workspace boundaries always take precedence over ordinary role permissions.',
  };
}
