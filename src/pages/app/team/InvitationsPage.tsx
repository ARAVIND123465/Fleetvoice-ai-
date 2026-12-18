import { useState } from 'react';
import { ArrowLeft, MailPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useTeamStore } from '@/stores/team.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BulkInvitationForm } from '@/components/administration/invitations/BulkInvitationForm';
import { InvitationTable } from '@/components/administration/invitations/InvitationTable';
import { InviteMemberDialog } from '@/components/administration/invitations/InviteMemberDialog';

export default function InvitationsPage(): JSX.Element {
  const {
    activeWorkspace,
    workspaceInvitations,
    workspaceRoles,
    workspaceDepartments,
    workspaceBranches,
    metrics,
  } = useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();

  const inviteMember = useTeamStore((s) => s.inviteMember);
  const resendInvitation = useTeamStore((s) => s.resendInvitation);
  const revokeInvitation = useTeamStore((s) => s.revokeInvitation);
  const changeInvitationRole = useTeamStore((s) => s.changeInvitationRole);
  const acceptSimulatedInvitation = useTeamStore((s) => s.acceptSimulatedInvitation);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const canInvite = hasPermission('team.invite');

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Onboarding Invites`}
        title="Team Invitation Management"
        description="Invite employees individually or in batch, inspect invitation previews, change pending roles, resend, revoke, or simulate acceptance cleanly."
        badgeLabel="No Live Email · No Real Tokens"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/team"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Team Overview
            </Link>
            {canInvite ? (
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

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/40 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      <InvitationTable
        invitations={workspaceInvitations}
        roles={workspaceRoles}
        canManageInvites={canInvite || hasPermission('team.remove')}
        onResend={(id) => {
          resendInvitation(id, sessionUser.fullName);
          setBanner(`Simulated resend executed for ${id}.`);
        }}
        onRevoke={(id) => {
          revokeInvitation(id, sessionUser.fullName);
          setBanner(`Revoked invitation ${id}.`);
        }}
        onChangeRole={(id, role) => {
          changeInvitationRole(id, role, sessionUser.fullName);
          setBanner(`Updated pending invitation ${id} role to ${role.name}.`);
        }}
        onAcceptPreview={(id) => {
          const res = acceptSimulatedInvitation(id);
          setBanner(
            res.ok && res.member
              ? `Simulated acceptance completed: ${res.member.fullName} joined active roster.`
              : (res.error ?? 'Unable to accept invitation.'),
          );
        }}
      />

      {canInvite ? (
        <BulkInvitationForm
          roles={workspaceRoles}
          departments={workspaceDepartments}
          branches={workspaceBranches}
          onInviteOne={(values, role) =>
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
      ) : null}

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
