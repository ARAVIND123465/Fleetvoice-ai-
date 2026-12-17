import { Suspense, lazy, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  History,
  Navigation,
  OctagonAlert,
  PauseCircle,
  Radar,
  Route,
  Truck,
  WifiOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { useTrackingSimulation } from '@/hooks/useTrackingSimulation';
import { calculateTrackingKPIs } from '@/services/mockTracking.service';
import { useCustomersStore } from '@/stores/customers.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { TrackingSimulationControls } from '../simulation/TrackingSimulationControls';
import { FleetTrackingDirectory } from '../vehicles/FleetTrackingDirectory';
import { TrackingKPICard } from '../vehicles/TrackingKPICard';
import { VehicleTrackingPanel } from '../vehicles/VehicleTrackingPanel';

const InteractiveFleetMap = lazy(() => import('./InteractiveFleetMap'));

export function TrackingDashboard(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  useTrackingSimulation(activeWorkspace.id);

  const allLocations = useTrackingStore((s) => s.locations);
  const allRoutes = useTrackingStore((s) => s.routes);
  const allGeofences = useTrackingStore((s) => s.geofences);
  const allAlerts = useTrackingStore((s) => s.alerts);
  const allWarehouses = useCustomersStore((s) => s.warehouses);

  const selectedVehicleId = useTrackingStore((s) => s.selectedVehicleId);
  const selectedGeofenceId = useTrackingStore((s) => s.selectedGeofenceId);
  const viewport = useTrackingStore((s) => s.viewport);
  const followVehicleId = useTrackingStore((s) => s.simulation.followVehicleId);

  const selectVehicle = useTrackingStore((s) => s.selectVehicle);
  const selectGeofence = useTrackingStore((s) => s.selectGeofence);
  const setFollowVehicle = useTrackingStore((s) => s.setFollowVehicle);
  const setViewport = useTrackingStore((s) => s.setViewport);
  const zoomIn = useTrackingStore((s) => s.zoomIn);
  const zoomOut = useTrackingStore((s) => s.zoomOut);
  const panBy = useTrackingStore((s) => s.panBy);
  const resetViewport = useTrackingStore((s) => s.resetViewport);
  const fitAllVehicles = useTrackingStore((s) => s.fitAllVehicles);
  const centerOnVehicle = useTrackingStore((s) => s.centerOnVehicle);

  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [shipmentFilter, setShipmentFilter] = useState('All');

  const wsLocations = useMemo(
    () =>
      allLocations.filter(
        (l) =>
          l.workspaceId === activeWorkspace.id &&
          (regionFilter === 'All Regions' || l.region === regionFilter) &&
          (shipmentFilter === 'All' || l.shipmentId === shipmentFilter),
      ),
    [allLocations, activeWorkspace.id, regionFilter, shipmentFilter],
  );

  const wsRoutes = useMemo(
    () => allRoutes.filter((r) => r.workspaceId === activeWorkspace.id),
    [allRoutes, activeWorkspace.id],
  );
  const wsGeofences = useMemo(
    () => allGeofences.filter((g) => g.workspaceId === activeWorkspace.id && !g.archived),
    [allGeofences, activeWorkspace.id],
  );
  const wsAlerts = useMemo(
    () => allAlerts.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAlerts, activeWorkspace.id],
  );
  const wsWarehouses = useMemo(
    () => allWarehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [allWarehouses, activeWorkspace.id],
  );

  const shipmentOptions = useMemo(() => {
    const ids = new Set<string>();
    allLocations
      .filter((l) => l.workspaceId === activeWorkspace.id && l.shipmentId)
      .forEach((l) => {
        if (l.shipmentId) ids.add(l.shipmentId);
      });
    return Array.from(ids);
  }, [allLocations, activeWorkspace.id]);

  const kpis = useMemo(() => calculateTrackingKPIs(wsLocations, wsAlerts), [wsLocations, wsAlerts]);

  const activeVehicle =
    wsLocations.find((l) => l.vehicleId === selectedVehicleId) ?? wsLocations[0] ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Geospatial Operations`}
        title="Live Fleet Tracking"
        description="Monitor simulated South India vehicle positions, route progress, geofence events, location freshness, and warehouse dock queues."
        badgeLabel="Simulation Mode"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/tracking/routes"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              Routes
            </Link>
            <Link
              to="/app/tracking/geofences"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Radar className="h-3.5 w-3.5" aria-hidden="true" />
              Geofences
            </Link>
            <Link
              to="/app/tracking/history"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              History &amp; Playback
            </Link>
            <Link
              to="/app/tracking/alerts"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Alerts ({kpis.criticalAlerts})
            </Link>
            <Link
              to="/app/tracking/warehouses"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Warehouses
            </Link>
            <Link
              to="/app/tracking/analytics"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
          </>
        }
      />

      <TrackingSimulationControls workspaceId={activeWorkspace.id} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <TrackingKPICard
          label="Total tracked"
          value={kpis.totalTracked}
          caption="Workspace tracked units"
          icon={Truck}
        />
        <TrackingKPICard
          label="Moving"
          value={kpis.movingCount}
          caption="Active corridor progression"
          icon={Navigation}
          tone="success"
        />
        <TrackingKPICard
          label="Stopped / Idle"
          value={`${kpis.stoppedCount} / ${kpis.idleCount}`}
          caption="Stationary / idle checkpoints"
          icon={PauseCircle}
        />
        <TrackingKPICard
          label="Offline & Stale"
          value={`${kpis.offlineCount} / ${kpis.staleCount}`}
          caption="Disconnected vs delayed signal"
          icon={WifiOff}
          tone={kpis.offlineCount + kpis.staleCount > 0 ? 'coral' : 'default'}
        />
        <TrackingKPICard
          label="Alerts & Deviations"
          value={`${kpis.criticalAlerts} / ${kpis.activeDeviations}`}
          caption={`At warehouses: ${kpis.atWarehouseCount}`}
          icon={OctagonAlert}
          tone={kpis.criticalAlerts > 0 ? 'coral' : 'default'}
        />
      </div>

      <div className="fv-card flex flex-wrap items-center gap-3 p-3.5 text-xs">
        <label className="font-semibold text-navy">
          Operational Region:
          <select
            aria-label="Filter map by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="ml-2 h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
          >
            {OPERATIONAL_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Shipment Filter:
          <select
            aria-label="Filter map by shipment"
            value={shipmentFilter}
            onChange={(e) => setShipmentFilter(e.target.value)}
            className="ml-2 h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
          >
            <option value="All">All Shipments</option>
            {shipmentOptions.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_0.85fr]">
        <Suspense fallback={<LoadingSkeleton />}>
          <InteractiveFleetMap
            locations={wsLocations}
            routes={wsRoutes}
            geofences={wsGeofences}
            warehouses={wsWarehouses}
            selectedVehicleId={activeVehicle?.vehicleId ?? null}
            selectedGeofenceId={selectedGeofenceId}
            viewport={viewport}
            onSelectVehicle={selectVehicle}
            onSelectGeofence={selectGeofence}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onPan={panBy}
            onResetViewport={resetViewport}
            onFitAll={fitAllVehicles}
            onCenterSelected={() => {
              if (activeVehicle) centerOnVehicle(activeVehicle.vehicleId);
            }}
            onToggleLayer={(key) => setViewport({ [key]: !viewport[key] })}
          />
        </Suspense>

        <FleetTrackingDirectory
          locations={wsLocations}
          selectedVehicleId={activeVehicle?.vehicleId ?? null}
          followVehicleId={followVehicleId}
          onSelectVehicle={selectVehicle}
          onCenterVehicle={centerOnVehicle}
          onToggleFollow={setFollowVehicle}
        />
      </div>

      {activeVehicle ? (
        <VehicleTrackingPanel
          vehicle={activeVehicle}
          route={wsRoutes.find((r) => r.vehicleId === activeVehicle.vehicleId)}
          alerts={wsAlerts.filter((a) => a.vehicleId === activeVehicle.vehicleId)}
        />
      ) : null}
    </div>
  );
}
