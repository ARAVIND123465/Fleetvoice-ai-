import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { PlatformUserTable } from '@/components/superadmin/PlatformUserTable';

export default function PlatformUsersPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.users.view" areaName="Platform Users">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Cross-Tenant Identity"
          title="Platform Users Directory"
          description="Monitor simulated organization users, MFA readiness status previews, and clear demo account lockouts without viewing passwords or private sessions."
          badgeLabel="Simulated · Zero Credentials"
          badgeTone="powder"
        />
        <PlatformUserTable />
      </div>
    </PlatformGuard>
  );
}
