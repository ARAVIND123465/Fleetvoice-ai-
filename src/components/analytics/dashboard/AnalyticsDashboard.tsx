import { useMemo } from 'react';
import { useAnalyticsFilters, useAnalyticsMetrics } from '@/hooks';
import { useShipmentsStore } from '@/stores/shipments.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { DistributionChart } from '../charts/DistributionChart';
import { PerformanceComparisonChart } from '../charts/PerformanceComparisonChart';
import { TimeSeriesChart } from '../charts/TimeSeriesChart';
import { DataQualityPanel } from '../data-quality/DataQualityPanel';
import { AnalyticsFilterBar } from '../filters/AnalyticsFilterBar';
import { AnalyticsDataTable } from './AnalyticsDataTable';
import { AnalyticsKPICard } from './AnalyticsKPICard';

export function AnalyticsDashboard(): JSX.Element {
  const { filter, updateFilter, updateDateRange, resetFilter } = useAnalyticsFilters();
  const { activeWorkspace, summary, trendPoints, warehouseSummaries } = useAnalyticsMetrics();
  const shipments = useShipmentsStore((s) => s.shipments);

  const metricList = useMemo(() => Object.values(summary.metrics), [summary.metrics]);

  const statusSlices = useMemo(() => {
    const wsShips = shipments.filter((s) => s.workspaceId === activeWorkspace.id);
    const counts = new Map<string, number>();
    wsShips.forEach((s) => counts.set(s.status, (counts.get(s.status) ?? 0) + 1));
    return Array.from(counts.entries()).map(([label, value]) => ({ label, value }));
  }, [shipments, activeWorkspace.id]);

  const warehouseBars = useMemo(
    () =>
      warehouseSummaries.map((w) => ({
        label: w.warehouseName.split(' ')[0] ?? w.warehouseId,
        primary: w.avgWaitingMinutes ?? 0,
        secondary: w.waitingThresholdViolations,
      })),
    [warehouseSummaries],
  );

  const drilldownRows = useMemo(
    () =>
      shipments
        .filter((s) => s.workspaceId === activeWorkspace.id)
        .slice(0, 6)
        .map((s) => ({
          id: s.id,
          cells: [
            s.referenceNumber,
            s.customerName,
            `${s.origin} -> ${s.destination}`,
            s.status,
            `${s.eta.delayDurationMinutes}m`,
          ],
          linkTo: `/app/shipments/${s.id}`,
        })),
    [shipments, activeWorkspace.id],
  );

  return (
    <div className="space-y-6">
      <AnalyticsFilterBar
        filter={filter}
        onUpdateFilter={updateFilter}
        onUpdateDateRange={updateDateRange}
        onReset={resetFilter}
      />

      {!summary.hasAnyRecords ? (
        <EmptyState
          title="No analytics records match active filters"
          description="Try widening the date range, clearing customer/warehouse filters, or resetting global filters."
          action={
            <button type="button" onClick={resetFilter} className="btn-primary text-xs">
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <section
            aria-label="Executive KPI grid"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {metricList.map((m) => (
              <AnalyticsKPICard key={m.id} metric={m} />
            ))}
          </section>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <TimeSeriesChart
              title="Operations & Voice Volume Trend"
              subtitle="Simulated daily shipment & call activity across active filter bounds"
              data={trendPoints}
              primaryLabel="Shipments"
              secondaryLabel="Voice Calls"
            />
            <DistributionChart
              title="Shipment Lifecycle Status Mix"
              subtitle="Computed directly from active workspace shipments"
              data={statusSlices}
            />
          </section>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <PerformanceComparisonChart
              title="Warehouse Dock Waiting Comparison"
              subtitle="Mean wait time (mins) & threshold violations (>40m)"
              data={warehouseBars}
              primaryLabel="Avg Wait (min)"
              secondaryLabel="Violations"
            />
            <AnalyticsDataTable
              title="Workspace Shipment Drill-Down"
              headers={['Shipment', 'Customer', 'Corridor', 'Status', 'Delay']}
              rows={drilldownRows}
            />
          </section>
        </>
      )}

      <DataQualityPanel
        issues={summary.dataQualityIssues}
        excludedCount={summary.totalExcludedRecords}
      />
    </div>
  );
}
