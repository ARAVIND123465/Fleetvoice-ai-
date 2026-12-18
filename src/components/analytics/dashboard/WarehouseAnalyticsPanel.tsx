import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { WarehousePerformanceSummary } from '@/types/analytics.types';
import type { WarehouseArrival } from '@/types/tracking.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PerformanceComparisonChart } from '../charts/PerformanceComparisonChart';
import { TimeSeriesChart } from '../charts/TimeSeriesChart';

interface WarehouseAnalyticsPanelProps {
  summaries: ReadonlyArray<WarehousePerformanceSummary>;
  queue: ReadonlyArray<WarehouseArrival>;
}

export function WarehouseAnalyticsPanel({
  summaries,
  queue,
}: WarehouseAnalyticsPanelProps): JSX.Element {
  const totals = useMemo(() => {
    const expected = summaries.reduce((s, w) => s + w.expectedArrivals, 0);
    const completed = summaries.reduce((s, w) => s + w.completedArrivals, 0);
    const waiting = summaries.reduce((s, w) => s + w.vehiclesWaiting, 0);
    const violations = summaries.reduce((s, w) => s + w.waitingThresholdViolations, 0);
    const incCount = summaries.reduce((s, w) => s + w.warehouseIncidents, 0);
    const validWaits = summaries
      .map((w) => w.avgWaitingMinutes)
      .filter((v): v is number => v !== null);
    const avgWait =
      validWaits.length > 0
        ? Math.round(validWaits.reduce((a, b) => a + b, 0) / validWaits.length)
        : null;
    const validLoads = summaries
      .map((w) => w.avgLoadingMinutes)
      .filter((v): v is number => v !== null);
    const avgLoad =
      validLoads.length > 0
        ? Math.round(validLoads.reduce((a, b) => a + b, 0) / validLoads.length)
        : null;
    const validUnloads = summaries
      .map((w) => w.avgUnloadingMinutes)
      .filter((v): v is number => v !== null);
    const avgUnload =
      validUnloads.length > 0
        ? Math.round(validUnloads.reduce((a, b) => a + b, 0) / validUnloads.length)
        : null;

    return {
      expected,
      completed,
      waiting,
      violations,
      incCount,
      avgWait,
      avgLoad,
      avgUnload,
    };
  }, [summaries]);

  if (summaries.length === 0) {
    return (
      <EmptyState
        title="No warehouse records in active workspace"
        description="Add a depot or switch workspace to inspect dock arrival & waiting metrics."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        {[
          { label: 'Expected Arrivals', value: String(totals.expected) },
          { label: 'Completed Arrivals', value: String(totals.completed) },
          { label: 'Vehicles Waiting', value: String(totals.waiting) },
          {
            label: 'Avg Waiting Duration',
            value: totals.avgWait !== null ? `${totals.avgWait} mins` : 'Unavailable',
          },
          {
            label: 'Avg Loading Duration',
            value: totals.avgLoad !== null ? `${totals.avgLoad} mins` : 'Unavailable',
          },
          {
            label: 'Avg Unloading Duration',
            value: totals.avgUnload !== null ? `${totals.avgUnload} mins` : 'Unavailable',
          },
          { label: 'Threshold Violations (>40m)', value: String(totals.violations) },
          { label: 'Warehouse Incidents', value: String(totals.incCount) },
        ].map((card) => (
          <div key={card.label} className="fv-card p-4">
            <span className="text-[11px] font-semibold text-navy-muted">{card.label}</span>
            <strong className="mt-1 block font-display text-xl font-bold text-navy">
              {card.value}
            </strong>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <PerformanceComparisonChart
          title="Queue Wait & Violations by Depot"
          subtitle="Derived from shared warehouse arrival fixtures"
          data={summaries.map((w) => ({
            label: w.warehouseName.split(' ')[0] ?? w.warehouseId,
            primary: w.avgWaitingMinutes ?? 0,
            secondary: w.waitingThresholdViolations,
          }))}
          primaryLabel="Avg Wait (min)"
          secondaryLabel="Violations (>40m)"
        />

        <TimeSeriesChart
          title="Arrival & Waiting Progression"
          subtitle="Illustrative dock turnaround trend across daily slots"
          data={[
            { label: '08:00', primary: Math.max(1, totals.expected - 2), secondary: 18 },
            { label: '10:00', primary: totals.expected, secondary: 24 },
            { label: '12:00', primary: totals.expected + 1, secondary: totals.avgWait ?? 22 },
            { label: '14:00', primary: totals.waiting + 2, secondary: totals.avgWait ?? 25 },
          ]}
          primaryLabel="Arrivals"
          secondaryLabel="Avg Wait (min)"
        />
      </div>

      <section className="fv-card space-y-3 p-5 text-xs">
        <strong className="block font-display text-base font-semibold text-navy">
          Depot Turnaround Breakdown ({queue.length} active queue event(s))
        </strong>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-3 py-2.5 font-semibold">Warehouse</th>
                <th className="px-3 py-2.5 font-semibold">Region</th>
                <th className="px-3 py-2.5 font-semibold">Expected / Done</th>
                <th className="px-3 py-2.5 font-semibold">Waiting Queue</th>
                <th className="px-3 py-2.5 font-semibold">Avg Wait</th>
                <th className="px-3 py-2.5 font-semibold">Violations</th>
                <th className="px-3 py-2.5 text-right font-semibold">Drill-down</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {summaries.map((w) => (
                <tr key={w.warehouseId} className="hover:bg-frost/50">
                  <td className="px-3 py-2.5 font-semibold text-navy">{w.warehouseName}</td>
                  <td className="px-3 py-2.5 text-navy">{w.region}</td>
                  <td className="px-3 py-2.5 font-mono text-navy">
                    {w.expectedArrivals} / {w.completedArrivals}
                  </td>
                  <td className="px-3 py-2.5 text-navy">{w.vehiclesWaiting}</td>
                  <td className="px-3 py-2.5 font-mono text-navy">
                    {w.avgWaitingMinutes !== null ? `${w.avgWaitingMinutes}m` : 'Unavailable'}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge tone={w.waitingThresholdViolations > 0 ? 'coral' : 'success'}>
                      {w.waitingThresholdViolations}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <Link
                      to={`/app/warehouses/${w.warehouseId}`}
                      className="font-semibold text-coral-deep hover:underline"
                    >
                      View Depot
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
