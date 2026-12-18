import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { SubscriptionManagementTable } from '@/components/superadmin/SubscriptionManagementTable';

export default function PlatformSubscriptionsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.subscriptions.view" areaName="Subscriptions Management">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Commercial Lifecycle"
          title="Customer Subscriptions Management"
          description="Monitor active, trial, past-due, and suspended tenant subscriptions with clear separation between recurring MRR and simulated trials."
          badgeLabel="Simulated Billing States"
          badgeTone="powder"
        />
        <SubscriptionManagementTable />
      </div>
    </PlatformGuard>
  );
}
