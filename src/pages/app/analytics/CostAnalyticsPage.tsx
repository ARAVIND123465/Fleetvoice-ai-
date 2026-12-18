import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { CostIntelligenceCalculator } from '@/components/analytics/costs/CostIntelligenceCalculator';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';

export default function CostAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Operational Cost & Efficiency Estimator"
        description="Transparent assumption-based modeling for coordination time savings, estimated Voice AI & telephony expenses, and operational disruption overheads."
        activePath="/app/analytics/costs"
      />
      <CostIntelligenceCalculator />
    </PageContainer>
  );
}
