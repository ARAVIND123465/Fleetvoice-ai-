import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsDashboard } from '@/components/analytics/dashboard/AnalyticsDashboard';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';

export default function AnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Executive Operational Analytics"
        description="Unified shipment, fleet, multilingual voice AI, incident turnaround, warehouse queue, workflow, knowledge, and efficiency metrics computed from shared workspace records."
        activePath="/app/analytics"
      />
      <AnalyticsDashboard />
    </PageContainer>
  );
}
