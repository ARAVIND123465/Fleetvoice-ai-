import { useMemo, useState } from 'react';
import { ArrowLeft, KeyRound, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useTeamStore } from '@/stores/team.store';
import { PLATFORM_SUPER_ADMIN_ISOLATION } from '@/types/permission.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { RoleCard } from '@/components/administration/roles/RoleCard';
import { RoleManagementTable } from '@/components/administration/roles/RoleManagementTable';

export default function RolesPage(): JSX.Element {
  const { activeWorkspace, workspaceMembers, workspaceRoles } = useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();
  const duplicateRole = usePermissionsStore((s) => s.duplicateRole);
  const deleteUnusedCustomRole = useTeamStore((s) => s.deleteUnusedCustomRole);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const countByRoleId = useMemo(() => {
    const map = new Map<string, number>();
    workspaceMembers.forEach((m) => map.set(m.primaryRoleId, (map.get(m.primaryRoleId) ?? 0) + 1));
    return map;
  }, [workspaceMembers]);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Role Governance`}
        title="Roles Management"
        description="Inspect protected baseline roles, duplicate blueprints, or build custom organization-scoped roles cleanly."
        badgeLabel={`${workspaceRoles.length} Roles`}
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/team"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Team Overview
            </Link>
            <Link
              to="/app/team/permissions"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Permission Matrix
            </Link>
            {hasPermission('roles.create') ? (
              <Link
                to="/app/team/roles/create"
                className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Create Custom Role
              </Link>
            ) : null}
          </>
        }
      />

      <div className="rounded-2xl border border-navy/15 bg-powder-soft/35 p-4 text-xs text-navy">
        <strong className="inline-flex items-center gap-1.5">
          <Shield className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          {PLATFORM_SUPER_ADMIN_ISOLATION.roleName}
        </strong>
        <p className="mt-1 text-navy-muted">{PLATFORM_SUPER_ADMIN_ISOLATION.note}</p>
      </div>

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'error'
              ? 'border-coral-deep/35 bg-coral-soft/25 text-coral-ink'
              : 'border-success/35 bg-success-soft text-success'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {workspaceRoles.map((r) => (
          <RoleCard
            key={r.id}
            role={r}
            assignedMemberCount={countByRoleId.get(r.id) ?? 0}
            onDuplicate={(id) => {
              const created = duplicateRole(activeWorkspace.id, id, sessionUser.fullName);
              if (created) {
                setFeedback({
                  type: 'ok',
                  text: `Created custom role duplicate "${created.name}".`,
                });
              }
            }}
            onDeleteCustom={(id) => {
              const res = deleteUnusedCustomRole(id, sessionUser.fullName);
              setFeedback(
                res.ok
                  ? { type: 'ok', text: `Deleted custom role ${id}.` }
                  : { type: 'error', text: res.error ?? 'Blocked deleting role.' },
              );
            }}
          />
        ))}
      </section>

      <RoleManagementTable roles={workspaceRoles} memberCountByRoleId={countByRoleId} />
    </PageContainer>
  );
}
