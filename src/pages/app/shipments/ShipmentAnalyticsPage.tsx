import { Suspense, lazy, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCustomersStore } from '@/stores/customers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const ShipmentAnalyticsPanel = lazy(
  () => import('@/components/shipments/analytics/ShipmentAnalyticsPanel'),
);

export default function ShipmentAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allShipments = useShipmentsStore((s) => s.shipments);
  const allVehicles = useFleetStore((s) => s.vehicles);
  const allCustomers = useCustomersStore((s) => s.customers);

  const wsShipments = useMemo(
    () => allShipments.filter((s) => s.workspaceId === activeWorkspace.id),
    [allShipments, activeWorkspace.id],
  );
  const wsVehicles = useMemo(
    () => allVehicles.filter((v) => v.workspaceId === activeWorkspace.id),
    [allVehicles, activeWorkspace.id],
  );
  const wsCustomers = useMemo(
    () => allCustomers.filter((c) => c.workspaceId === activeWorkspace.id),
    [allCustomers, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Fulfillment Metrics`}
        title="Shipment Analytics"
        description="Illustrative on-time rate, regional spread, delay duration, and vehicle capacity utilization computed directly from shared workspace fixtures."
        badgeLabel="Illustrative Analytics"
        badgeTone="coral"
        actions={
          <Link
            to="/app/shipments"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Shipments
          </Link>
        }
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <ShipmentAnalyticsPanel
          shipments={wsShipments}
          vehicles={wsVehicles}
          customers={wsCustomers}
        />
      </Suspense>
    </PageContainer>
  );
}
