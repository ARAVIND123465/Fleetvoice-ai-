import { Suspense, lazy, useEffect, useMemo } from 'react';
import { ArrowLeft, ExternalLink, PhoneCall, Play, Truck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTrackingSimulation } from '@/hooks/useTrackingSimulation';
import { useVehicleTracking } from '@/hooks/useVehicleTracking';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LocationAlertTable } from '@/components/tracking/alerts/LocationAlertTable';
import { GeofenceEventTimeline } from '@/components/tracking/geofences/GeofenceEventTimeline';
import { LocationHistoryTable } from '@/components/tracking/history/LocationHistoryTable';
import { RouteProgressIndicator } from '@/components/tracking/routes/RouteProgressIndicator';
import { TrackingSimulationControls } from '@/components/tracking/simulation/TrackingSimulationControls';
import { VehicleTrackingPanel } from '@/components/tracking/vehicles/VehicleTrackingPanel';

const InteractiveFleetMap = lazy(() => import('@/components/tracking/map/InteractiveFleetMap'));

export default function VehicleTrackingPage(): JSX.Element {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  useTrackingSimulation(activeWorkspace.id);

  const { location, route, alerts, geofenceEvents, history, relatedCalls } =
    useVehicleTracking(vehicleId);

  const allGeofences = useTrackingStore((s) => s.geofences);
  const allWarehouses = useCustomersStore((s) => s.warehouses);
  const viewport = useTrackingStore((s) => s.viewport);
  const zoomIn = useTrackingStore((s) => s.zoomIn);
  const zoomOut = useTrackingStore((s) => s.zoomOut);
  const panBy = useTrackingStore((s) => s.panBy);
  const resetViewport = useTrackingStore((s) => s.resetViewport);
  const fitAllVehicles = useTrackingStore((s) => s.fitAllVehicles);
  const centerOnVehicle = useTrackingStore((s) => s.centerOnVehicle);
  const setViewport = useTrackingStore((s) => s.setViewport);
  const selectVehicle = useTrackingStore((s) => s.selectVehicle);
  const acknowledgeAlert = useTrackingStore((s) => s.acknowledgeAlert);
  const assignAlertOperator = useTrackingStore((s) => s.assignAlertOperator);
  const resolveAlert = useTrackingStore((s) => s.resolveAlert);
  const dismissAlert = useTrackingStore((s) => s.dismissAlert);

  useEffect(() => {
    if (vehicleId) {
      selectVehicle(vehicleId);
      centerOnVehicle(vehicleId);
    }
  }, [vehicleId, selectVehicle, centerOnVehicle]);

  const wsGeofences = useMemo(
    () => allGeofences.filter((g) => g.workspaceId === activeWorkspace.id && !g.archived),
    [allGeofences, activeWorkspace.id],
  );
  const wsWarehouses = useMemo(
    () => allWarehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [allWarehouses, activeWorkspace.id],
  );

  if (!location) {
    return (
      <PageContainer>
        <EmptyState
          title="Tracked vehicle not found"
          description="The requested vehicle is not present in the active workspace simulation."
          action={
            <Link to="/app/tracking" className="btn-primary text-xs">
              Back to Live Tracking
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`Vehicle Tracker · ${location.region}`}
        title={`${location.registrationNumber} Live Telemetry`}
        description={`Assigned driver: ${location.driverName} · ${location.vehicleCategory} · Destination: ${location.destination}`}
        badgeLabel={`${location.trackingStatus} · Simulated`}
        badgeTone={
          location.trackingStatus === 'Breakdown reported' ||
          location.trackingStatus === 'Delayed' ||
          location.trackingStatus === 'Offline'
            ? 'coral'
            : 'powder'
        }
        actions={
          <>
            <Link
              to="/app/tracking"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Vehicles
            </Link>
            <Link
              to={`/app/fleet/${location.vehicleId}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Vehicle Profile
            </Link>
            {location.tripId ? (
              <Link
                to={`/app/tracking/playback/${location.tripId}`}
                className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Replay Trip {location.tripId}
              </Link>
            ) : null}
          </>
        }
      />

      <TrackingSimulationControls workspaceId={activeWorkspace.id} />

      {(location.trackingStatus === 'Offline' ||
        location.trackingStatus === 'Location unavailable' ||
        location.freshness === 'Stale location') && (
        <div
          role="status"
          className="rounded-2xl border border-coral-deep/30 bg-coral-soft/45 px-4 py-3 text-xs font-semibold text-coral-ink"
        >
          {location.trackingStatus === 'Offline' ||
          location.trackingStatus === 'Location unavailable'
            ? `Vehicle telemetry is currently ${location.trackingStatus.toLowerCase()}. Showing last known simulated location (${location.lastKnownLocationLabel} as of ${location.lastKnownAt}) rather than inferring live movement.`
            : `Location freshness is ${location.freshness.toLowerCase()} (${location.minutesSinceUpdate} mins since last simulated update). Verify status via Voice AI check-in before dispatching recovery.`}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        <Suspense fallback={<LoadingSkeleton rows={5} />}>
          <InteractiveFleetMap
            locations={[location]}
            routes={route ? [route] : []}
            geofences={wsGeofences}
            warehouses={wsWarehouses}
            selectedVehicleId={location.vehicleId}
            viewport={viewport}
            onSelectVehicle={(id) => selectVehicle(id)}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onPan={panBy}
            onResetViewport={resetViewport}
            onFitAll={fitAllVehicles}
            onCenterSelected={() => centerOnVehicle(location.vehicleId)}
            onToggleLayer={(key) => setViewport({ [key]: !viewport[key] })}
          />
        </Suspense>

        <div className="space-y-4">
          <VehicleTrackingPanel vehicle={location} route={route} alerts={alerts} />

          {route ? (
            <div className="fv-card space-y-3 p-5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-navy">Route Progress</h2>
                {location.tripId ? (
                  <Link
                    to={`/app/trips/${location.tripId}`}
                    className="inline-flex items-center gap-1 font-semibold text-powder-deep hover:underline"
                  >
                    Open Trip {location.tripId}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
              <RouteProgressIndicator route={route} />
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-navy-muted">
                <span>Planned Arrival: {route.plannedArrival}</span>
                <span>·</span>
                <span>Current ETA: {route.currentEstimatedEta}</span>
              </div>
            </div>
          ) : null}

          <div className="fv-card space-y-3 p-5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-navy">
                Related Voice Conversations ({relatedCalls.length})
              </h2>
              <Link to="/app/live-calls" className="font-semibold text-powder-deep hover:underline">
                Voice Console
              </Link>
            </div>
            {relatedCalls.length === 0 ? (
              <p className="text-navy-muted">
                No simulated voice calls logged for {location.registrationNumber} yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {relatedCalls.map((call) => (
                  <li
                    key={call.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3"
                  >
                    <div>
                      <strong className="inline-flex items-center gap-1.5 text-navy">
                        <PhoneCall className="h-3.5 w-3.5 text-coral-ink" aria-hidden="true" />
                        {call.purpose} ({call.language})
                      </strong>
                      <p className="text-[11px] text-navy-muted">
                        Agent: {call.agentName} · {call.resolutionOutcome}
                      </p>
                    </div>
                    <Link
                      to={`/app/conversations/${call.id}`}
                      className="rounded-lg bg-navy px-2.5 py-1 font-semibold text-frost hover:bg-navy-mid"
                    >
                      Inspect Transcript
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-navy">
            Active Location Alerts ({alerts.length})
          </h2>
          <StatusBadge tone="powder">Vehicle-scoped</StatusBadge>
        </div>
        <LocationAlertTable
          alerts={alerts}
          onAcknowledge={(id) => acknowledgeAlert(id, actorName)}
          onAssignOperator={assignAlertOperator}
          onResolve={(id) => resolveAlert(id, actorName)}
          onDismiss={dismissAlert}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-navy">
            Geofence Crossing Events ({geofenceEvents.length})
          </h2>
          <GeofenceEventTimeline events={geofenceEvents} />
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-navy">
            Recent Location Breadcrumbs
          </h2>
          <LocationHistoryTable points={history?.points ?? []} />
        </section>
      </div>
    </PageContainer>
  );
}
