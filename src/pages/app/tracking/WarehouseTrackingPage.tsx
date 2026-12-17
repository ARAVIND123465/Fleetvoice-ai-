import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCustomersStore } from '@/stores/customers.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { WarehouseQueuePanel } from '@/components/tracking/warehouses/WarehouseQueuePanel';

export default function WarehouseTrackingPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWarehouses = useCustomersStore((s) => s.warehouses);
  const allQueue = useTrackingStore((s) => s.warehouseQueue);
  const allAlerts = useTrackingStore((s) => s.alerts);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('All');

  const wsWarehouses = useMemo(
    () => allWarehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [allWarehouses, activeWorkspace.id],
  );
  const wsQueue = useMemo(
    () => allQueue.filter((q) => q.workspaceId === activeWorkspace.id),
    [allQueue, activeWorkspace.id],
  );
  const wsAlerts = useMemo(
    () => allAlerts.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAlerts, activeWorkspace.id],
  );

  const visibleWarehouses = useMemo(
    () =>
      selectedWarehouseId === 'All'
        ? wsWarehouses
        : wsWarehouses.filter((w) => w.id === selectedWarehouseId),
    [wsWarehouses, selectedWarehouseId],
  );

  const visibleQueue = useMemo(
    () =>
      selectedWarehouseId === 'All'
        ? wsQueue
        : wsQueue.filter((q) => q.warehouseId === selectedWarehouseId),
    [wsQueue, selectedWarehouseId],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Yard & Dock Intelligence`}
        title="Warehouse Location & Arrival Monitoring"
        description="Track vehicles currently parked or waiting inside regional depot and cold-storage boundaries, dock turnaround metrics, and simulated coordinator calls."
        badgeLabel="Simulated Queue"
        badgeTone="powder"
        actions={
          <Link
            to="/app/tracking"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Live Fleet Map
          </Link>
        }
      />

      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <label className="flex items-center gap-2 font-semibold text-navy">
          <span>Filter Depot / Facility:</span>
          <select
            value={selectedWarehouseId}
            onChange={(e) => setSelectedWarehouseId(e.target.value)}
            aria-label="Filter warehouses by facility"
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
          >
            <option value="All">All Facilities ({wsWarehouses.length})</option>
            {wsWarehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.city})
              </option>
            ))}
          </select>
        </label>
        <Link to="/app/warehouses" className="font-semibold text-powder-deep hover:underline">
          Open Warehouse Directory
        </Link>
      </div>

      <WarehouseQueuePanel warehouses={visibleWarehouses} queue={visibleQueue} alerts={wsAlerts} />
    </PageContainer>
  );
}
