import { useMemo, useState } from 'react';
import { Crosshair, Eye, Navigation, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FLEET_VEHICLE_TYPES, OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import type { TrackingStatus, VehicleLocation } from '@/types/tracking.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { TrackingStatusBadge } from './TrackingFreshnessBadge';

const TRACKING_STATUS_OPTIONS: ReadonlyArray<TrackingStatus> = [
  'Moving',
  'Stopped',
  'Idle',
  'At warehouse',
  'Delayed',
  'Breakdown reported',
  'Offline',
  'Location unavailable',
];

interface FleetTrackingDirectoryProps {
  locations: ReadonlyArray<VehicleLocation>;
  selectedVehicleId: string | null;
  followVehicleId: string | null;
  onSelectVehicle: (vehicleId: string) => void;
  onCenterVehicle: (vehicleId: string) => void;
  onToggleFollow: (vehicleId: string | null) => void;
}

export function FleetTrackingDirectory({
  locations,
  selectedVehicleId,
  followVehicleId,
  onSelectVehicle,
  onCenterVehicle,
  onToggleFollow,
}: FleetTrackingDirectoryProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'reg' | 'speed' | 'freshness'>('reg');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = locations.filter((l) => {
      if (statusFilter !== 'All' && l.trackingStatus !== statusFilter) return false;
      if (regionFilter !== 'All Regions' && l.region !== regionFilter) return false;
      if (categoryFilter !== 'All' && l.vehicleCategory !== categoryFilter) return false;
      if (q) {
        const hay = [
          l.registrationNumber,
          l.driverName,
          l.vehicleCategory,
          l.shipmentId ?? '',
          l.currentLocationLabel,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'speed') return b.speedKmph - a.speedKmph;
      if (sortBy === 'freshness') return a.minutesSinceUpdate - b.minutesSinceUpdate;
      return a.registrationNumber.localeCompare(b.registrationNumber);
    });
  }, [locations, statusFilter, regionFilter, categoryFilter, search, sortBy]);

  return (
    <aside aria-label="Tracked fleet directory" className="fv-card flex flex-col gap-3 p-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-navy">
          Fleet Directory ({filtered.length})
        </h2>
        <select
          aria-label="Sort tracked vehicles"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'reg' | 'speed' | 'freshness')}
          className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-[11px] font-semibold text-navy"
        >
          <option value="reg">Sort: Reg</option>
          <option value="speed">Sort: Speed</option>
          <option value="freshness">Sort: Update Age</option>
        </select>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search tracked fleet directory"
          placeholder="Reg number, driver, shipment, location..."
          className="h-9 w-full rounded-xl border border-navy/15 bg-frost/70 pl-8 pr-3 text-xs text-navy"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select
          aria-label="Filter directory by tracking status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 rounded-lg border border-navy/15 bg-surface px-2 text-[11px] font-semibold text-navy"
        >
          <option value="All">All Statuses</option>
          {TRACKING_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter directory by region"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="h-8 rounded-lg border border-navy/15 bg-surface px-2 text-[11px] font-semibold text-navy"
        >
          {OPERATIONAL_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter directory by vehicle category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-8 rounded-lg border border-navy/15 bg-surface px-2 text-[11px] font-semibold text-navy"
        >
          <option value="All">All Categories</option>
          {FLEET_VEHICLE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tracked vehicles match"
          description="Reset directory filters to inspect active fleet locations."
        />
      ) : (
        <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
          {filtered.map((loc) => {
            const isSelected = loc.vehicleId === selectedVehicleId;
            const isFollowing = loc.vehicleId === followVehicleId;
            return (
              <div
                key={loc.vehicleId}
                className={`rounded-2xl border p-3 transition-colors ${
                  isSelected
                    ? 'border-powder-deep bg-powder-soft/55'
                    : 'border-navy/10 bg-frost/60 hover:bg-frost'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectVehicle(loc.vehicleId)}
                    className="text-left"
                  >
                    <strong className="font-mono text-sm text-navy">
                      {loc.registrationNumber}
                    </strong>
                    <div className="text-[11px] text-navy-muted">
                      {loc.driverName} · {loc.vehicleCategory}
                    </div>
                  </button>
                  <TrackingStatusBadge status={loc.trackingStatus} />
                </div>

                <div className="mt-2 text-[11px] text-navy-muted">
                  <div className="truncate font-medium text-navy">{loc.currentLocationLabel}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-2">
                    <span>Shipment: {loc.shipmentId ?? 'None'}</span>
                    <span>Speed: {loc.speedKmph} km/h</span>
                    <span>Updated: {loc.lastKnownAt}</span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCenterVehicle(loc.vehicleId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                  >
                    <Crosshair className="h-3 w-3" aria-hidden="true" />
                    Center
                  </button>
                  <button
                    type="button"
                    aria-pressed={isFollowing}
                    onClick={() => onToggleFollow(isFollowing ? null : loc.vehicleId)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                      isFollowing
                        ? 'bg-navy text-frost'
                        : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
                    }`}
                  >
                    <Navigation className="h-3 w-3" aria-hidden="true" />
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                  <Link
                    to={`/app/fleet/${loc.vehicleId}`}
                    aria-label={`View profile for ${loc.registrationNumber}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    Profile
                  </Link>
                  {loc.shipmentId ? (
                    <Link
                      to={`/app/shipments/${loc.shipmentId}`}
                      className="rounded-lg border border-navy/15 bg-surface px-2 py-1 font-mono text-[11px] font-semibold text-powder-deep hover:underline"
                    >
                      {loc.shipmentId}
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
