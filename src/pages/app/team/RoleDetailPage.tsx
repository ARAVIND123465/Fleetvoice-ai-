import { useState } from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { usePermissionsStore } from '@/stores/permissions.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { CustomRoleBuilder } from '@/components/administration/roles/CustomRoleBuilder';
import { StatusBadge } from '@/components/shared/StatusBadge';

export default function RoleDetailPage(): JSX.Element {
  const { roleId } = useParams();
  const { activeWorkspace, workspaceMembers, workspaceRoles } = useTeamMembers();
  const { grantedSet, sessionUser, hasPermission } = usePermissions();
  const updateCustomRole = usePermissionsStore((s) => s.updateCustomRole);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const role = workspaceRoles.find((r) => r.id === roleId);
  if (!role) {
    return (
      <PageContainer className="max-w-[1100px]">
        <EmptyState
          title="Role Not Found"
          description="This role does not exist inside the active workspace."
          action={
            <Link to="/app/team/roles" className="btn-primary text-xs">
              Back to Roles
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const assignedMembers = workspaceMembers.filter((m) => m.primaryRoleId === role.id);

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · ${role.id}`}
        title={role.name}
        description={role.description}
        badgeLabel={role.roleType}
        badgeTone={role.isProtected ? 'powder' : 'coral'}
        actions={
          <Link
            to="/app/team/roles"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Roles
          </Link>
        }
      />

      {savedNotice ? (
        <div
          role="status"
          className="rounded-2xl border border-success/35 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          {savedNotice}
        </div>
      ) : null}

      <section className="fv-card space-y-3 p-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="inline-flex items-center gap-1.5 text-navy">
            <Shield className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Scope: {role.defaultScopeType} · Assigned Members: {assignedMembers.length}
          </strong>
          <StatusBadge tone={role.isApprovalAuthority ? 'success' : 'powder'}>
            {role.isApprovalAuthority ? 'Approval Authority Eligible' : 'Non-Approver'}
          </StatusBadge>
        </div>

        {role.isProtected ? (
          <p className="text-navy-muted">
            Mandatory system-defined baseline role is immutable. Duplicate this role if you need a
            customized variant.
          </p>
        ) : null}

        <div className="flex flex-wrap gap-1.5 pt-2">
          {role.permissions.map((perm) => (
            <code
              key={perm}
              className="rounded bg-powder-soft px-2 py-1 font-mono text-[11px] text-navy"
            >
              {perm}
            </code>
          ))}
        </div>
      </section>

      {!role.isProtected && hasPermission('roles.update') ? (
        <CustomRoleBuilder
          granterAllowed={grantedSet}
          submitLabel="Update Custom Role"
          initialValues={{
            name: role.name,
            description: role.description,
            defaultScopeType: role.defaultScopeType,
            isApprovalAuthority: role.isApprovalAuthority,
            permissions: role.permissions,
            sensitiveActionRestrictionsText: role.sensitiveActionRestrictions.join(' '),
          }}
          onSaveRole={(values) => {
            const res = updateCustomRole({
              roleId: role.id,
              values,
              granterAllowed: grantedSet,
              actorName: sessionUser.fullName,
            });
            if (res.ok) setSavedNotice(`Updated custom role "${values.name}".`);
            return res;
          }}
        />
      ) : null}
    </PageContainer>
  );
}
