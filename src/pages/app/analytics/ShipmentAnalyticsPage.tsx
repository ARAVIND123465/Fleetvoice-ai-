import { lazy, Suspense, useMemo } from 'react';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useCustomersStore } from '@/stores/customers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsDataTable } from '@/components/analytics/dashboard/AnalyticsDataTable';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { AnalyticsKPICard } from '@/components/analytics/dashboard/AnalyticsKPICard';

const ShipmentAnalyticsPanel = lazy(
  () => import('@/components/shipments/analytics/ShipmentAnalyticsPanel'),
);

export default function ShipmentAnalyticsPage(): JSX.Element {
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const shipments = useShipmentsStore((s) => s.shipments);
  const vehicles = useFleetStore((s) => s.vehicles);
  const customers = useCustomersStore((s) => s.customers);

  const wsShipments = useMemo(
    () => shipments.filter((s) => s.workspaceId === activeWorkspace.id),
    [shipments, activeWorkspace.id],
  );
  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id),
    [vehicles, activeWorkspace.id],
  );
  const wsCustomers = useMemo(
    () => customers.filter((c) => c.workspaceId === activeWorkspace.id),
    [customers, activeWorkspace.id],
  );

  const rows = useMemo(
    () =>
      wsShipments.map((s) => ({
        id: s.id,
        cells: [
          s.referenceNumber,
          s.customerName,
          s.category,
          `${s.origin} -> ${s.destination}`,
          s.status,
          `${s.eta.delayDurationMinutes}m`,
        ],
        linkTo: `/app/shipments/${s.id}`,
      })),
    [wsShipments],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Shipment Performance Analytics"
        description="On-time delivery calculated strictly from completed Delivered shipments with valid promised timestamps (incomplete shipments never count as successful deliveries)."
        activePath="/app/analytics/shipments"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsKPICard metric={summary.metrics.totalShipments} />
        <AnalyticsKPICard metric={summary.metrics.completedDeliveries} />
        <AnalyticsKPICard metric={summary.metrics.onTimeDeliveryRate} />
        <AnalyticsKPICard metric={summary.metrics.shipmentDelayRate} />
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <ShipmentAnalyticsPanel
          shipments={wsShipments}
          vehicles={wsVehicles}
          customers={wsCustomers}
        />
      </Suspense>

      <AnalyticsDataTable
        title="Shipment Performance Table (Click to Drill Down)"
        headers={['Shipment', 'Customer', 'Category', 'Route', 'Status', 'ETA Delta']}
        rows={rows}
      />
    </PageContainer>
  );
}
