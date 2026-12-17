import { useMemo } from 'react';
import { TRACKING_CITY_HUBS, TRACKING_CORRIDOR_EDGES } from '@/data/tracking.mock';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { Warehouse } from '@/types/customer.types';
import type { Geofence } from '@/types/geofence.types';
import type { TrackingViewportState, VehicleLocation, VehicleRoute } from '@/types/tracking.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { GeofenceOverlay } from '../geofences/GeofenceOverlay';
import { VehicleMarker } from '../markers/VehicleMarker';
import { VehicleMarkerPopup } from '../markers/VehicleMarkerPopup';
import { MapControls } from './MapControls';
import { MapLegend } from './MapLegend';

interface InteractiveFleetMapProps {
  locations: ReadonlyArray<VehicleLocation>;
  routes: ReadonlyArray<VehicleRoute>;
  geofences: ReadonlyArray<Geofence>;
  warehouses: ReadonlyArray<Warehouse>;
  selectedVehicleId: string | null;
  selectedGeofenceId?: string | null;
  viewport: TrackingViewportState;
  onSelectVehicle: (vehicleId: string) => void;
  onSelectGeofence?: (geofenceId: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPan: (dx: number, dy: number) => void;
  onResetViewport: () => void;
  onFitAll: () => void;
  onCenterSelected: () => void;
  onToggleLayer: (
    key: 'showRoutes' | 'showGeofences' | 'showWarehouses' | 'clusterMarkers' | 'fullscreen',
  ) => void;
}

export default function InteractiveFleetMap({
  locations,
  routes,
  geofences,
  warehouses,
  selectedVehicleId,
  selectedGeofenceId,
  viewport,
  onSelectVehicle,
  onSelectGeofence,
  onZoomIn,
  onZoomOut,
  onPan,
  onResetViewport,
  onFitAll,
  onCenterSelected,
  onToggleLayer,
}: InteractiveFleetMapProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const cityMap = useMemo(() => new Map(TRACKING_CITY_HUBS.map((c) => [c.id, c])), []);

  const selectedVehicle =
    locations.find((l) => l.vehicleId === selectedVehicleId) ?? locations[0] ?? null;

  // Deterministic proximity clustering when Cluster toggle is enabled
  const { visibleVehicles, clusterBadges } = useMemo(() => {
    if (!viewport.clusterMarkers) {
      return { visibleVehicles: locations, clusterBadges: [] };
    }
    const groups = new Map<string, VehicleLocation[]>();
    locations.forEach((loc) => {
      const cellKey = `${Math.round(loc.x / 45)}:${Math.round(loc.y / 45)}`;
      const bucket = groups.get(cellKey) ?? [];
      bucket.push(loc);
      groups.set(cellKey, bucket);
    });
    const singles: VehicleLocation[] = [];
    const clusters: Array<{
      id: string;
      x: number;
      y: number;
      count: number;
      leadVehicleId: string;
    }> = [];
    groups.forEach((bucket, key) => {
      if (bucket.length === 1) {
        singles.push(bucket[0]);
      } else {
        const avgX = Math.round(bucket.reduce((s, v) => s + v.x, 0) / bucket.length);
        const avgY = Math.round(bucket.reduce((s, v) => s + v.y, 0) / bucket.length);
        clusters.push({
          id: key,
          x: avgX,
          y: avgY,
          count: bucket.length,
          leadVehicleId: bucket[0].vehicleId,
        });
      }
    });
    return { visibleVehicles: singles, clusterBadges: clusters };
  }, [locations, viewport.clusterMarkers]);

  const renderSvgCanvas = (tall: boolean): JSX.Element => (
    <div className="overflow-hidden rounded-2xl border border-navy/15 bg-frost/80">
      <MapControls
        viewport={viewport}
        hasSelectedVehicle={Boolean(selectedVehicle)}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onPan={onPan}
        onReset={onResetViewport}
        onFitAll={onFitAll}
        onCenterSelected={onCenterSelected}
        onToggleLayer={onToggleLayer}
      />

      <div className={tall ? 'h-[480px] bg-frost/60' : 'h-[370px] bg-frost/60'}>
        <svg
          viewBox="0 0 540 390"
          role="img"
          aria-label="Illustrative South India fleet tracking map across Bengaluru, Chennai, Coimbatore, Salem, Hosur, Hyderabad, Kochi, Madurai, and Tiruchirappalli"
          className="h-full w-full"
        >
          <g
            transform={`translate(${270 * (1 - viewport.zoom) + viewport.panX} ${
              195 * (1 - viewport.zoom) + viewport.panY
            }) scale(${viewport.zoom})`}
          >
            {[75, 155, 235, 315].map((yPos) => (
              <line
                key={`lat-${yPos}`}
                x1="20"
                y1={yPos}
                x2="520"
                y2={yPos}
                stroke="var(--fv-line)"
                strokeDasharray="3 7"
              />
            ))}

            {/* Base Corridor Trunk Graph */}
            {TRACKING_CORRIDOR_EDGES.map((edge) => {
              const from = cityMap.get(edge.fromCityId);
              const to = cityMap.get(edge.toCityId);
              if (!from || !to) return null;
              return (
                <line
                  key={edge.id}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="var(--fv-powder)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Geofence Overlays */}
            {viewport.showGeofences ? (
              <GeofenceOverlay
                geofences={geofences}
                selectedGeofenceId={selectedGeofenceId}
                onSelectGeofence={onSelectGeofence}
              />
            ) : null}

            {/* Active Route Progress & Simulated Deviations */}
            {viewport.showRoutes
              ? routes.map((route) => {
                  const polylineStr = route.points.map((p) => `${p.x},${p.y}`).join(' ');
                  const completedPts = route.points.filter((p) => p.completed);
                  const completedStr = completedPts.map((p) => `${p.x},${p.y}`).join(' ');
                  const devStr = route.deviationPoints.map((d) => `${d.x},${d.y}`).join(' ');
                  const isFocused = selectedVehicle?.vehicleId === route.vehicleId;

                  return (
                    <g key={route.id} opacity={isFocused ? 1 : 0.65}>
                      <polyline
                        points={polylineStr}
                        fill="none"
                        stroke="var(--fv-powder-deep)"
                        strokeWidth={isFocused ? '3.5' : '2'}
                        strokeDasharray="5 4"
                      />
                      {completedPts.length >= 2 ? (
                        <polyline
                          points={completedStr}
                          fill="none"
                          stroke="var(--fv-navy)"
                          strokeWidth={isFocused ? '4' : '2.5'}
                          strokeLinecap="round"
                        />
                      ) : null}
                      {route.deviationPoints.length >= 2 ? (
                        <polyline
                          points={devStr}
                          fill="none"
                          stroke="var(--fv-coral-deep)"
                          strokeWidth="3"
                          strokeDasharray="4 3"
                        />
                      ) : null}
                    </g>
                  );
                })
              : null}

            {/* City Hub Labels */}
            {TRACKING_CITY_HUBS.map((city) => (
              <g key={city.id} transform={`translate(${city.x}, ${city.y})`}>
                <circle r="4.5" fill="var(--fv-surface)" stroke="var(--fv-navy)" strokeWidth="2" />
                <text x="9" y="3.5" fill="var(--fv-navy)" fontSize="10.5" fontWeight="700">
                  {city.name}
                </text>
              </g>
            ))}

            {/* Warehouse & Depot Pins */}
            {viewport.showWarehouses
              ? warehouses.map((wh) => {
                  const matchedCity =
                    TRACKING_CITY_HUBS.find((c) =>
                      wh.city.toLowerCase().includes(c.name.toLowerCase()),
                    ) ?? TRACKING_CITY_HUBS[1];
                  return (
                    <rect
                      key={wh.id}
                      x={matchedCity.x - 10}
                      y={matchedCity.y + 7}
                      width="10"
                      height="10"
                      rx="2"
                      fill={wh.status === 'Congested' ? 'var(--fv-coral)' : 'var(--fv-navy)'}
                      stroke="var(--fv-surface)"
                      strokeWidth="1.5"
                    >
                      <title>{`${wh.name} (${wh.status})`}</title>
                    </rect>
                  );
                })
              : null}

            {/* Cluster Badges */}
            {clusterBadges.map((cl) => (
              <g
                key={cl.id}
                transform={`translate(${cl.x}, ${cl.y})`}
                className="cursor-pointer"
                onClick={() => onSelectVehicle(cl.leadVehicleId)}
              >
                <circle r="14" fill="var(--fv-navy)" stroke="var(--fv-powder)" strokeWidth="2.5" />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill="var(--fv-frost)"
                  fontSize="11"
                  fontWeight="800"
                >
                  {cl.count}
                </text>
              </g>
            ))}

            {/* Vehicle Markers */}
            {visibleVehicles.map((vehicle) => (
              <VehicleMarker
                key={vehicle.vehicleId}
                vehicle={vehicle}
                selected={selectedVehicle?.vehicleId === vehicle.vehicleId}
                reducedMotion={reducedMotion}
                onSelect={onSelectVehicle}
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-navy/10 bg-powder-soft/45 px-3 py-2 text-[11px] font-medium text-navy">
        Illustrative Schematic Corridor Map (No external map keys or live GPS tracking). Routes do
        not represent turn-by-turn navigation guidance.
      </div>

      {renderSvgCanvas(false)}
      <MapLegend />

      {selectedVehicle ? (
        <VehicleMarkerPopup vehicle={selectedVehicle} onCenterOnMap={onCenterSelected} />
      ) : null}

      <Dialog
        open={viewport.fullscreen}
        onOpenChange={(open) => open !== viewport.fullscreen && onToggleLayer('fullscreen')}
      >
        <DialogContent className="max-w-[920px] p-5">
          <DialogTitle>Fullscreen Simulated Fleet Tracking Map</DialogTitle>
          <DialogDescription>
            Illustrative South Indian corridor map with simulated geofence perimeters and vehicle
            markers.
          </DialogDescription>
          <div className="mt-3">{renderSvgCanvas(true)}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
