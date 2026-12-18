import { PageHeader } from '@/components/shared/PageHeader';
import { PlanVersioningPanel } from '@/components/superadmin/PlanVersioningPanel';

export default function PlatformPlansPage(): JSX.Element {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commercial Catalog"
        title="Plan Tiers & Versioning"
        description="Manage custom plan versions, voice minute allowances, and vehicle quotas without mutating published tenant contracts."
        badgeLabel="Custom Tiers · Simulated"
        badgeTone="powder"
      />
      <PlanVersioningPanel />
    </div>
  );
}
