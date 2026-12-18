import { useState } from 'react';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useTeamStore } from '@/stores/team.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { AdministrationDashboard } from '@/components/administration/dashboard/AdministrationDashboard';
import { InviteMemberDialog } from '@/components/administration/invitations/InviteMemberDialog';

export default function TeamPage(): JSX.Element {
  const { activeWorkspace, workspaceRoles, workspaceDepartments, workspaceBranches, metrics } =
    useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();
  const inviteMember = useTeamStore((s) => s.inviteMember);

  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AdministrationDashboard
        canInvite={hasPermission('team.invite')}
        canCreateRole={hasPermission('roles.create')}
        onOpenInvite={() => setInviteOpen(true)}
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
