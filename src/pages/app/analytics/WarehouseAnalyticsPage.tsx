import { useMemo } from 'react';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useTrackingStore } from '@/stores/tracking.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { WarehouseAnalyticsPanel } from '@/components/analytics/dashboard/WarehouseAnalyticsPanel';

export default function WarehouseAnalyticsPage(): JSX.Element {
  const { activeWorkspace, warehouseSummaries } = useAnalyticsMetrics();
  const warehouseQueue = useTrackingStore((s) => s.warehouseQueue);

  const wsQueue = useMemo(
    () => warehouseQueue.filter((q) => q.workspaceId === activeWorkspace.id),
    [warehouseQueue, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Warehouse & Depot Turnaround Analytics"
        description="Expected arrivals, bay queues, loading/unloading durations, waiting violations (>40m), and warehouse incidents derived from shared depot fixtures."
        activePath="/app/analytics/warehouses"
      />

      <WarehouseAnalyticsPanel summaries={warehouseSummaries} queue={wsQueue} />
    </PageContainer>
  );
}
