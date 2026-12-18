import { useState } from 'react';
import { ArrowLeft, MailPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useTeamStore } from '@/stores/team.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { InviteMemberDialog } from '@/components/administration/invitations/InviteMemberDialog';
import { TeamMemberTable } from '@/components/administration/members/TeamMemberTable';

export default function MembersPage(): JSX.Element {
  const {
    activeWorkspace,
    workspaceMembers,
    workspaceRoles,
    workspaceDepartments,
    workspaceBranches,
    metrics,
  } = useTeamMembers();
  const { sessionUser, hasPermission, hasAnyPermission } = usePermissions();

  const inviteMember = useTeamStore((s) => s.inviteMember);
  const updateMemberAssignment = useTeamStore((s) => s.updateMemberAssignment);
  const suspendMember = useTeamStore((s) => s.suspendMember);
  const reactivateMember = useTeamStore((s) => s.reactivateMember);
  const removeMember = useTeamStore((s) => s.removeMember);

  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Employee Roster`}
        title="Team Member Directory"
        description="Search, filter, assign roles, update departments/branches, or suspend workspace members safely with last-owner protection."
        badgeLabel={`${workspaceMembers.length} Workspace Members`}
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
            {hasPermission('team.invite') ? (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
              >
                <MailPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Invite Member
              </button>
            ) : null}
          </>
        }
      />

      <TeamMemberTable
        members={workspaceMembers}
        roles={workspaceRoles}
        departments={workspaceDepartments}
        branches={workspaceBranches}
        canEditMembers={hasPermission('roles.assign') || hasPermission('team.update')}
        canSuspendOrRemove={hasAnyPermission(['team.suspend', 'team.remove'])}
        onChangeAssignment={({ memberId, roleId, departmentId, primaryBranchId }) => {
          const roleDef = roleId ? workspaceRoles.find((r) => r.id === roleId) : undefined;
          return updateMemberAssignment({
            memberId,
            roleId,
            mappedSessionRole: roleDef?.mappedSessionRole,
            departmentId,
            primaryBranchId,
            actorName: sessionUser.fullName,
          });
        }}
        onSuspendMember={(id) => suspendMember(id, sessionUser.fullName)}
        onReactivateMember={(id) => reactivateMember(id, sessionUser.fullName)}
        onRemoveMember={(id) => removeMember(id, sessionUser.fullName)}
      />

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        roles={workspaceRoles}
        departments={workspaceDepartments}
        branches={workspaceBranches}
        onInvite={(values, role) =>
          inviteMember({
            workspaceId: activeWorkspace.id,
            organizationId: 'ORG-ACTIVE',
            values,
            role,
            invitedByName: sessionUser.fullName,
            maxTeamMembers: metrics.maxTeamMembersAllowance,
          })
        }
      />
    </PageContainer>
  );
}
