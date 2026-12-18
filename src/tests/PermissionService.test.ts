import { describe, expect, it } from 'vitest';
import { SYSTEM_DEFAULT_ROLES } from '@/config/defaultRoles';
import { INITIAL_TEAM_MEMBERS } from '@/data/administration.mock';
import {
  canAccessResource,
  computeEffectivePermissions,
  filterRecordsByAccessScope,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  validateDelegationScope,
  validateRoleDependencies,
} from '@/services/permission.service';

describe('Task 20 — Centralized Permission Service, Default-Deny, Dependencies & Scoped Filtering', () => {
  it('enforces default-deny behavior across missing, undefined, or suspended accounts', () => {
    expect(hasPermission(undefined, 'fleet.view')).toBe(false);
    expect(hasPermission([], 'team.invite')).toBe(false);
    expect(hasAnyPermission(new Set(['fleet.view']), ['team.remove', 'billing.manage'])).toBe(
      false,
    );
    expect(hasAllPermissions(new Set(['fleet.view']), ['fleet.view', 'fleet.update'])).toBe(false);

    // Suspended member (MEM-108 Vinay Menon) defaults to zero effective permissions
    const suspendedMember = INITIAL_TEAM_MEMBERS.find((m) => m.id === 'MEM-108')!;
    const resolvedSuspended = computeEffectivePermissions({
      member: suspendedMember,
      roles: SYSTEM_DEFAULT_ROLES,
    });
    expect(resolvedSuspended.allowedSet.size).toBe(0);
    expect(hasPermission(resolvedSuspended.allowedSet, 'analytics.view')).toBe(false);

    // Active Dispatcher keeps assigned permissions & safety precedence warnings
    const dispatcher = INITIAL_TEAM_MEMBERS.find((m) => m.id === 'MEM-104')!;
    const resolvedDisp = computeEffectivePermissions({
      member: dispatcher,
      roles: SYSTEM_DEFAULT_ROLES,
    });
    expect(hasPermission(resolvedDisp.allowedSet, 'incidents.create')).toBe(true);
    expect(hasPermission(resolvedDisp.allowedSet, 'approvals.decide')).toBe(false);
    expect(resolvedDisp.restrictedActions.length).toBeGreaterThanOrEqual(1);
  });

  it('detects missing permission dependencies and prevents privilege escalation beyond admin scope', () => {
    const depWarnings = validateRoleDependencies(['voice_agents.publish', 'workflows.publish']);
    expect(depWarnings.length).toBe(2);
    expect(depWarnings[0].missingDependencies).toContain('voice_agents.view');

    // Organization Admin lacks billing.manage -> delegation check rejects custom role trying to add billing.manage
    const orgAdmin = SYSTEM_DEFAULT_ROLES.find((r) => r.id === 'ROLE-ADMIN')!;
    const adminSet = new Set(orgAdmin.permissions);
    const escalationCheck = validateDelegationScope(adminSet, ['fleet.view', 'billing.manage']);
    expect(escalationCheck.valid).toBe(false);
    expect(escalationCheck.unauthorizedPermissions).toEqual(['billing.manage']);
  });

  it('evaluates regional, branch, department, and explicit resource scopes consistently', () => {
    const records = [
      { id: 'V-1', region: 'Tamil Nadu', branchId: 'BR-SLM-DC', departmentId: 'DEPT-DISP' },
      { id: 'V-2', region: 'Kerala', branchId: 'BR-COK-LOG', departmentId: 'DEPT-ANL' },
    ];

    const tamilBranchOnly = filterRecordsByAccessScope(
      records,
      {
        memberStatus: 'Active',
        scopeType: 'Assigned branch',
        allowedBranchIds: ['BR-SLM-DC'],
        allowedRegions: ['Tamil Nadu'],
        allowedDepartmentIds: [],
        explicitResourceIds: [],
      },
      (r) => ({
        region: r.region,
        branchId: r.branchId,
        departmentId: r.departmentId,
        resourceId: r.id,
      }),
    );
    expect(tamilBranchOnly.map((r) => r.id)).toEqual(['V-1']);

    expect(
      canAccessResource(
        {
          memberStatus: 'Suspended',
          scopeType: 'Organization-wide',
        },
        { region: 'Tamil Nadu' },
      ),
    ).toBe(false);

    expect(
      canAccessResource(
        {
          memberStatus: 'Active',
          scopeType: 'Explicitly assigned resources',
          explicitResourceIds: ['V-2'],
        },
        { resourceId: 'V-1' },
      ),
    ).toBe(false);
  });
});
