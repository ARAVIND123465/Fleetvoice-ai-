import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TRIP_STATUSES } from '@/data/trips.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { TripTable } from '@/components/trips/TripTable';

export default function TripsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allTrips = useTripsStore((s) => s.trips);
  const updateTripStatus = useTripsStore((s) => s.updateTripStatus);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const wsTrips = useMemo(
    () =>
      allTrips.filter((t) => {
        if (t.workspaceId !== activeWorkspace.id) return false;
        if (statusFilter !== 'All' && t.status !== statusFilter) return false;
        if (search.trim()) {
          const hay = [
            t.id,
            t.tripName,
            t.origin,
            t.destination,
            t.assignedVehicleReg ?? '',
            t.assignedDriverName ?? '',
            ...t.shipmentIds,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      }),
    [allTrips, activeWorkspace.id, statusFilter, search],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Multi-Stop Dispatch`}
        title="Trips"
        description="Coordinate simulated vehicle trips carrying single or multiple shipments with stop sequences, capacity checks, and exception tracking. Corridors and distances are illustrative."
        badgeLabel="Simulated Trip Planning"
        badgeTone="powder"
        actions={
          <Link to="/app/trips/create" className="btn-primary gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Trip
          </Link>
        }
      />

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
            placeholder="Search trip ID, route, vehicle, driver or shipment..."
            className="h-10 w-full rounded-xl border border-navy/15 bg-frost/70 pl-9 pr-3 text-sm text-navy"
          />
        </div>

        <label className="font-semibold text-navy">
          Trip Status:
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            {TRIP_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>
      </div>

      <TripTable
        trips={wsTrips}
        onCompleteTrip={(id) => updateTripStatus(id, 'Completed', actorName)}
        onCancelTrip={(id) => updateTripStatus(id, 'Cancelled', actorName)}
      />
    </PageContainer>
  );
}
