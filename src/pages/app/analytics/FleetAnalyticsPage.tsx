import { lazy, Suspense, useMemo } from 'react';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useFleetStore } from '@/stores/fleet.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsDataTable } from '@/components/analytics/dashboard/AnalyticsDataTable';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { AnalyticsKPICard } from '@/components/analytics/dashboard/AnalyticsKPICard';

const FleetAnalyticsPanel = lazy(() => import('@/components/fleet/analytics/FleetAnalyticsPanel'));

export default function FleetAnalyticsPage(): JSX.Element {
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const vehicles = useFleetStore((s) => s.vehicles);
  const maintenance = useFleetStore((s) => s.maintenance);
  const routes = useTrackingStore((s) => s.routes);

  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [vehicles, activeWorkspace.id],
  );
  const wsMaint = useMemo(
    () => maintenance.filter((m) => m.workspaceId === activeWorkspace.id),
    [maintenance, activeWorkspace.id],
  );
  const wsIncidents = useMemo(
    () => MOCK_CONTROL_TOWER_INCIDENTS.filter((i) => i.workspaceId === activeWorkspace.id),
    [activeWorkspace.id],
  );

  const tableRows = useMemo(
    () =>
      wsVehicles.map((v) => {
        const route = routes.find((r) => r.vehicleId === v.id);
        return {
          id: v.id,
          cells: [
            v.registrationNumber,
            v.vehicleType,
            v.region,
            v.status,
            `${v.odometerKm.toLocaleString()} km`,
            route ? `${route.progress.simulatedDistanceTraveledKm} km` : 'Idle/Parked',
          ],
          linkTo: `/app/fleet/${v.id}`,
        };
      }),
    [wsVehicles, routes],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Fleet Performance Analytics"
        description="Illustrative fleet utilization, availability, service cadence, and mileage distribution. Analytics do NOT infer mechanical roadworthiness or score drivers."
        activePath="/app/analytics/fleet"
      />

      <div className="rounded-2xl border border-navy/15 bg-powder-soft/35 p-3.5 text-xs text-navy">
        <strong>Governance Rule:</strong> Utilization metrics never certify roadworthiness and never
        compute employee or driver safety ratings.
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <AnalyticsKPICard metric={summary.metrics.fleetUtilization} />
        <AnalyticsKPICard metric={summary.metrics.vehicleAvailability} />
        <AnalyticsKPICard metric={summary.metrics.avgIncidentResolutionTime} />
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <FleetAnalyticsPanel vehicles={wsVehicles} maintenance={wsMaint} incidents={wsIncidents} />
      </Suspense>

      <AnalyticsDataTable
        title="Fleet Vehicle Performance Directory"
        headers={['Registration', 'Category', 'Region', 'Status', 'Odometer', 'Sim. Distance']}
        rows={tableRows}
      />
    </PageContainer>
  );
}
