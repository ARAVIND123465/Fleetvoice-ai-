import { PageHeader } from '@/components/shared/PageHeader';
import { FeatureFlagManager } from '@/components/superadmin/FeatureFlagManager';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformFeatureFlagsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.feature_flags.manage" areaName="Feature Flags & Rollouts">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Technical Feature Rollouts"
          title="Feature Flags & Targeted Cohorts"
          description="Toggle technical feature flags across rollout percentages independently from tenant billing plan tiers."
          badgeLabel="Simulated · Audited Toggles"
          badgeTone="coral"
        />
        <FeatureFlagManager />
      </div>
    </PlatformGuard>
  );
}
