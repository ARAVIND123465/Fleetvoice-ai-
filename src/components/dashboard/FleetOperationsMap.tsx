import { useMemo, useState } from 'react';
import { Expand, MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import { MAP_CORRIDOR_ROUTES, MAP_HUB_NODES, VEHICLE_STATUSES } from '@/data/fleet.mock';
import { useReducedMotion } from '@/hooks';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { ControlTowerVehicle, VehicleStatus } from '@/types/fleet.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { DashboardEmptyState } from './DashboardEmptyState';

interface FleetOperationsMapProps {
  workspaceId: string;
  onInspectVehicle: (vehicle: ControlTowerVehicle) => void;
}

const STATUS_VAR_COLOR: Readonly<Record<VehicleStatus, string>> = {
  'In transit': 'var(--fv-navy)',
  Idle: 'var(--fv-muted)',
  Delayed: 'var(--fv-coral-deep)',
  Breakdown: 'var(--fv-coral)',
  'At warehouse': 'var(--fv-powder-deep)',
  'Delivery completed': 'var(--fv-success)',
};

export function FleetOperationsMap({
  workspaceId,
  onInspectVehicle,
}: FleetOperationsMapProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const vehicles = useDashboardStore((s) => s.vehicles);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const selectedVehicleId = useDashboardStore((s) => s.selectedVehicleId);
  const selectVehicle = useDashboardStore((s) => s.selectVehicle);
  const setRegionFilter = useDashboardStore((s) => s.setRegionFilter);

  const [statusFilter, setStatusFilter] = useState<'All' | VehicleStatus>('All');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [expanded, setExpanded] = useState<boolean>(false);

  const hubMap = useMemo(() => new Map(MAP_HUB_NODES.map((h) => [h.id, h])), []);

  const filteredVehicles = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          v.workspaceId === workspaceId &&
          (regionFilter === 'All Regions' || v.region === regionFilter) &&
          (statusFilter === 'All' || v.status === statusFilter),
      ),
    [vehicles, workspaceId, regionFilter, statusFilter],
  );

  const selectedVehicle =
    filteredVehicles.find((v) => v.id === selectedVehicleId) ?? filteredVehicles[0] ?? null;

  const renderSvgMap = (compact: boolean): JSX.Element => (
    <div className="relative overflow-hidden rounded-2xl border border-navy/15 bg-frost/80">
      <div className="flex items-center justify-between gap-2 border-b border-navy/10 bg-surface/90 px-3 py-2 text-[11px]">
        <span className="font-semibold text-navy-muted">
          Simulated Corridor Map (Illustrative GPS positions only)
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out map"
            onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Reset map zoom"
            onClick={() => setZoomLevel(1)}
            className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Zoom in map"
            onClick={() => setZoomLevel((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
            className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={cn('overflow-hidden bg-frost/50', compact ? 'h-[310px]' : 'h-[440px]')}>
        <svg
          viewBox="0 0 540 390"
          role="img"
          aria-label="Simulated logistics route map connecting Bengaluru, Chennai, Coimbatore, Salem, Hyderabad, and Kochi"
          className="h-full w-full"
        >
          <g
            transform={`translate(${270 * (1 - zoomLevel)} ${195 * (1 - zoomLevel)}) scale(${zoomLevel})`}
          >
            {/* Subtle schematic grid lines */}
            {[80, 160, 240, 320].map((yPos) => (
              <line
                key={`grid-y-${yPos}`}
                x1="20"
                y1={yPos}
                x2="520"
                y2={yPos}
                stroke="var(--fv-line)"
                strokeDasharray="4 6"
              />
            ))}

            {/* Corridor routes */}
            {MAP_CORRIDOR_ROUTES.map((route) => {
              const from = hubMap.get(route.fromHubId);
              const to = hubMap.get(route.toHubId);
              if (!from || !to) return null;
              return (
                <line
                  key={route.id}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="var(--fv-powder-deep)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="6 4"
                />
              );
            })}

            {/* Corridor Hub Nodes */}
            {MAP_HUB_NODES.map((hub) => (
              <g key={hub.id} transform={`translate(${hub.x}, ${hub.y})`}>
                <circle r="6" fill="var(--fv-surface)" stroke="var(--fv-navy)" strokeWidth="2.5" />
                <text x="11" y="4" fill="var(--fv-navy)" fontSize="11" fontWeight="700">
                  {hub.name}
                </text>
              </g>
            ))}

            {/* Simulated Vehicle Markers */}
            {filteredVehicles.map((vehicle) => {
              const isSelected = selectedVehicle?.id === vehicle.id;
              const isAlert = vehicle.status === 'Breakdown' || vehicle.status === 'Delayed';
              const markerFill = STATUS_VAR_COLOR[vehicle.status];
              return (
                <g
                  key={vehicle.id}
                  transform={`translate(${vehicle.x}, ${vehicle.y})`}
                  className="cursor-pointer"
                  tabIndex={0}
                  role="button"
                  aria-label={`Select vehicle ${vehicle.registrationNumber} (${vehicle.status})`}
                  aria-pressed={isSelected}
                  onClick={() => selectVehicle(vehicle.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectVehicle(vehicle.id);
                    }
                  }}
                >
                  {isAlert && !reducedMotion ? (
                    <circle r="17" fill="var(--fv-coral)" opacity="0.22">
                      <animate
                        attributeName="r"
                        values="11;20;11"
                        dur="2.2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  ) : null}

                  <circle
                    r={isSelected ? 12 : 9.5}
                    fill={markerFill}
                    stroke="var(--fv-surface)"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="13"
                    y="-10"
                    width="58"
                    height="19"
                    rx="6"
                    fill="var(--fv-surface)"
                    stroke={isSelected ? 'var(--fv-coral)' : 'var(--fv-line)'}
                    strokeWidth={isSelected ? '1.5' : '1'}
                  />
                  <text x="18" y="3" fill="var(--fv-navy)" fontSize="9.5" fontWeight="700">
                    {vehicle.registrationNumber.slice(0, 5)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );

  return (
    <section aria-label="Live fleet operations map" className="fv-card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-navy">
              Live Fleet Operations Map
            </h2>
            <StatusBadge tone="coral">Simulated Map</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Illustrative South India corridor visualization across Bengaluru, Chennai, Coimbatore,
            Salem, Hyderabad, and Kochi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="Expand fleet operations map"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy hover:bg-powder-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          <Expand className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Expand Map</span>
        </button>
      </div>

      {/* Status filters */}
      <div
        role="group"
        aria-label="Filter vehicles by status"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(['All', ...VEHICLE_STATUSES] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'min-h-[30px] rounded-full border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                active
                  ? 'border-navy bg-navy text-frost'
                  : 'border-navy/15 bg-frost/70 text-navy-muted hover:text-navy',
              )}
            >
              {status}
            </button>
          );
        })}
      </div>

      {filteredVehicles.length === 0 ? (
        <DashboardEmptyState
          title="No simulated vehicles match this filter"
          description="Try selecting All Regions or switching back to All vehicle statuses."
          onResetFilters={() => {
            setStatusFilter('All');
            setRegionFilter('All Regions');
          }}
        />
      ) : (
        <>
          {renderSvgMap(true)}

          {/* Map Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-navy-muted">
            {VEHICLE_STATUSES.map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: STATUS_VAR_COLOR[status] }}
                  className="h-2.5 w-2.5 rounded-full"
                />
                <span>{status}</span>
              </span>
            ))}
          </div>

          {/* Selected Vehicle Popup Info Card */}
          {selectedVehicle ? (
            <div className="rounded-2xl border border-navy/15 bg-frost/75 p-4 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy/10 pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
                    <strong className="text-sm font-bold text-navy">
                      {selectedVehicle.registrationNumber}
                    </strong>
                    <StatusBadge
                      tone={
                        selectedVehicle.status === 'Breakdown' ||
                        selectedVehicle.status === 'Delayed'
                          ? 'coral'
                          : selectedVehicle.status === 'Delivery completed'
                            ? 'success'
                            : 'powder'
                      }
                    >
                      {selectedVehicle.status}
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-navy-muted">
                    Driver: {selectedVehicle.driverName} · Shipment: {selectedVehicle.shipmentId}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectVehicle(selectedVehicle)}
                  className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1.5 text-[11px] font-bold text-navy hover:bg-powder-soft"
                >
                  Open Vehicle Drawer
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-navy-muted">
                    Current Location
                  </span>
                  <span className="font-semibold text-navy">{selectedVehicle.currentLocation}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-navy-muted">
                    Destination
                  </span>
                  <span className="font-semibold text-navy">{selectedVehicle.destination}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-navy-muted">
                    Estimated Arrival
                  </span>
                  <span className="font-semibold text-navy">
                    {selectedVehicle.estimatedArrival}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-navy-muted">
                    Last Update
                  </span>
                  <span className="font-semibold text-navy">{selectedVehicle.lastUpdate}</span>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-[820px] p-5">
          <DialogTitle>Expanded Corridor Map (Simulated)</DialogTitle>
          <DialogDescription>
            Illustrative South India corridor view. Simulated positions do not represent live GPS
            telematics.
          </DialogDescription>
          <div className="mt-3">{renderSvgMap(false)}</div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
