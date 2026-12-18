import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { ServiceHealthGrid } from '@/components/superadmin/ServiceHealthGrid';

export default function PlatformHealthPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.health.view" areaName="Platform System Health">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Infrastructure Telemetry"
          title="Platform System Health"
          description="Inspect simulated subsystem availability, P95 latency, error rate trends, and clear separation between Healthy, Degraded, Outage, and Simulated components."
          badgeLabel="Simulated Health Monitor"
          badgeTone="powder"
        />
        <ServiceHealthGrid />
      </div>
    </PlatformGuard>
  );
}
