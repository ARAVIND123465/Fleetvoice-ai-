import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useWorkspaceSettings } from '@/hooks';
import { useSettingsStore } from '@/stores/settings.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { SessionManagementTable } from '@/components/settings/security/SessionManagementTable';

export default function SessionsPage(): JSX.Element {
  const { activeWorkspace, sessionUser } = usePermissions();
  const { workspaceSessions } = useWorkspaceSettings();
  const revokeSimulatedSession = useSettingsStore((s) => s.revokeSimulatedSession);
  const revokeOtherSimulatedSessions = useSettingsStore((s) => s.revokeOtherSimulatedSessions);

  const [banner, setBanner] = useState<string | null>(null);

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${sessionUser.fullName} · Devices`}
        title="Simulated Sessions & Devices"
        description="Inspect demonstration sessions and test simulated session revocation or sign-out from other devices cleanly."
        badgeLabel="Simulation Only"
        badgeTone="powder"
        actions={
          <Link
            to="/app/profile"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            My Profile
          </Link>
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

      <SessionManagementTable
        sessions={workspaceSessions}
        onRevokeSession={(id) => {
          revokeSimulatedSession(id, sessionUser.fullName);
          setBanner(`Simulated revocation completed for session ${id}.`);
        }}
        onRevokeOthers={() => {
          revokeOtherSimulatedSessions(activeWorkspace.id, sessionUser.fullName);
          setBanner('Simulated sign-out executed across other demonstration sessions.');
        }}
      />
    </PageContainer>
  );
}
