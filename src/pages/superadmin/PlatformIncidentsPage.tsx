import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { PlatformIncidentManager } from '@/components/superadmin/PlatformIncidentManager';

export default function PlatformIncidentsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.incidents.view" areaName="Platform Incidents">
      <div className="space-y-6">
        <PageHeader
          eyebrow="SaaS Reliability Incidents"
          title="Platform Infrastructure Incidents"
          description="Track platform-level service disruptions separately from customer fleet breakdown events."
          badgeLabel="SaaS Reliability Only"
          badgeTone="coral"
        />
        <PlatformIncidentManager />
      </div>
    </PlatformGuard>
  );
}
