import { PageHeader } from '@/components/shared/PageHeader';
import { OrganizationTable } from '@/components/superadmin/OrganizationTable';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

export default function OrganizationsPage(): JSX.Element {
  const organizations = useSuperAdminStore((s) => s.organizations);

  return (
    <PlatformGuard permission="platform.orgs.view" areaName="Organizations Directory">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Tenant Lifecycle"
          title="Organizations Directory"
          description="Search customer organizations, inspect subscription plans, fleet counts, and simulated account statuses without accessing tenant operational transcripts."
          badgeLabel="Metadata Only · Simulated"
          badgeTone="powder"
        />
        <OrganizationTable organizations={organizations} />
      </div>
    </PlatformGuard>
  );
}
