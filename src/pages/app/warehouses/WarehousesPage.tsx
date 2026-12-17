import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { WAREHOUSE_LOCATION_TYPES } from '@/data/warehouses.mock';
import { useCustomersStore } from '@/stores/customers.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { WarehouseForm } from '@/components/warehouses/WarehouseForm';
import { WarehouseTable } from '@/components/warehouses/WarehouseTable';

export default function WarehousesPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWarehouses = useCustomersStore((s) => s.warehouses);
  const addWarehouse = useCustomersStore((s) => s.addWarehouse);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const wsWarehouses = useMemo(
    () =>
      allWarehouses.filter((w) => {
        if (w.workspaceId !== activeWorkspace.id) return false;
        if (typeFilter !== 'All' && w.locationType !== typeFilter) return false;
        if (search.trim()) {
          const hay = [w.id, w.name, w.city, w.state, w.locationType].join(' ').toLowerCase();
          if (!hay.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      }),
    [allWarehouses, activeWorkspace.id, typeFilter, search],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Facilities & Hubs`}
        title="Warehouses and Depots"
        description="Manage simulated warehouses, distribution centers, fleet depots, and dock operating instructions. Does not call real geocoding APIs."
        badgeLabel="Simulated Locations"
        badgeTone="powder"
      />

      <WarehouseForm onAddWarehouse={(values) => addWarehouse(activeWorkspace.id, values)} />

      <div className="fv-card flex flex-wrap items-center gap-3 p-4 text-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search warehouse ID, name, or city..."
            className="h-10 w-full rounded-xl border border-navy/15 bg-frost/70 pl-9 pr-3 text-sm text-navy"
          />
        </div>

        <label className="font-semibold text-navy">
          Location Type:
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-surface px-2.5 font-semibold text-navy"
          >
            <option value="All">All Types</option>
            {WAREHOUSE_LOCATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <WarehouseTable warehouses={wsWarehouses} />
    </PageContainer>
  );
}
