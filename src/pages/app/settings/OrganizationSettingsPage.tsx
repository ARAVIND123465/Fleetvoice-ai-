import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { useOrganization, usePermissions, useTeamMembers } from '@/hooks';
import { useTeamStore } from '@/stores/team.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';
import { OrganizationProfileForm } from '@/components/settings/organization/OrganizationProfileForm';
import { OwnershipTransferModal } from '@/components/settings/organization/OwnershipTransferModal';

export default function OrganizationSettingsPage(): JSX.Element {
  const { activeWorkspace, orgSettings, updateOrganizationSettings, workspaceTransfers } =
    useOrganization();
  const { workspaceMembers } = useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();
  const executeSimulatedOwnershipTransfer = useTeamStore(
    (s) => s.executeSimulatedOwnershipTransfer,
  );

  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);

  const canEdit = hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Identity`}
          title="Organization Profile Settings"
          description="Maintain organization identity, onboarding defaults, time zone, and local browser logo preview without uploading external assets."
          badgeLabel="Frontend Only"
          badgeTone="powder"
          actions={
            canEdit ? (
              <button
                type="button"
                onClick={() => setTransferOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-coral-deep/35 bg-coral-soft/35 px-3 text-xs font-semibold text-coral-ink"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Ownership Transfer Preview
              </button>
            ) : null
          }
        />

        {savedBanner ? (
          <div
            role="status"
            className="rounded-2xl border border-success/35 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
          >
            {savedBanner}
          </div>
        ) : null}

        <PermissionGuard permission="organization.update">{null}</PermissionGuard>

        <OrganizationProfileForm
          key={orgSettings.workspaceId}
          settings={orgSettings}
          canEdit={canEdit}
          onSave={(vals, logoPatch) => {
            updateOrganizationSettings(activeWorkspace.id, vals, sessionUser.fullName, logoPatch);
            setSavedBanner(`Saved organization profile settings for ${vals.organizationName}.`);
          }}
        />

        {workspaceTransfers.length > 0 ? (
          <section className="fv-card space-y-2 p-5 text-xs">
            <strong className="font-display text-base text-navy">
              Simulated Ownership Transfer Log
            </strong>
            {workspaceTransfers.map((tr) => (
              <div key={tr.id} className="rounded-xl border border-navy/10 bg-frost/60 p-3">
                <strong>
                  {tr.fromMemberName} → {tr.toMemberName}
                </strong>{' '}
                · {tr.timestampLabel} ({tr.notes})
              </div>
            ))}
          </section>
        ) : null}

        <OwnershipTransferModal
          open={transferOpen}
          onOpenChange={setTransferOpen}
          members={workspaceMembers}
          onTransfer={(fromId, toId) => {
            const res = executeSimulatedOwnershipTransfer({
              workspaceId: activeWorkspace.id,
              fromMemberId: fromId,
              toMemberId: toId,
            });
            if (res.ok) {
              setSavedBanner('Executed simulated organization ownership transfer.');
            }
            return res;
          }}
        />
      </SettingsNavLayout>
    </PageContainer>
  );
}
