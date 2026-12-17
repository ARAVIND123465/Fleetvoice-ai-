import { AlertTriangle, ExternalLink, MapPin, Navigation, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LocationAlert } from '@/types/locationAlert.types';
import type { VehicleLocation, VehicleRoute } from '@/types/tracking.types';
import { TrackingFreshnessBadge, TrackingStatusBadge } from './TrackingFreshnessBadge';

interface VehicleTrackingPanelProps {
  vehicle: VehicleLocation;
  route?: VehicleRoute;
  alerts: ReadonlyArray<LocationAlert>;
}

export function VehicleTrackingPanel({
  vehicle,
  route,
  alerts,
}: VehicleTrackingPanelProps): JSX.Element {
  const openAlerts = alerts.filter((a) => a.status !== 'Resolved' && a.status !== 'Dismissed');

  return (
    <section
      aria-label="Selected vehicle telemetry panel"
      className="dark-surface rounded-card border border-navy bg-navy p-5 text-xs text-frost shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-frost/10 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-base font-bold text-frost">
              {vehicle.registrationNumber}
            </span>
            <TrackingStatusBadge status={vehicle.trackingStatus} />
            <TrackingFreshnessBadge freshness={vehicle.freshness} />
          </div>
          <p className="mt-1 text-powder">
            Driver: <strong className="text-frost">{vehicle.driverName}</strong> ·{' '}
            {vehicle.vehicleCategory} · Destination: {vehicle.destination}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/app/tracking/vehicles/${vehicle.vehicleId}`}
            className="inline-flex items-center gap-1 rounded-xl bg-coral px-3 py-1.5 font-bold text-navy hover:bg-coral-soft"
          >
            <span>Open Dedicated Tracker</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-frost/15 bg-surface/10 p-3">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-powder">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {vehicle.sourceKind}
          </span>
          <strong className="mt-1 block text-frost">{vehicle.currentLocationLabel}</strong>
          <span className="mt-0.5 block text-[11px] text-powder/80">
            Last known: {vehicle.lastKnownLocationLabel} ({vehicle.lastKnownAt})
          </span>
        </div>

        <div className="rounded-xl border border-frost/15 bg-surface/10 p-3">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-powder">
            <Radio className="h-3 w-3" aria-hidden="true" />
            Tracking Connectivity
          </span>
          <strong className="mt-1 block text-frost">{vehicle.freshness}</strong>
          <span className="mt-0.5 block text-[11px] text-powder/80">
            Operational Status: {vehicle.trackingStatus}
          </span>
        </div>

        <div className="rounded-xl border border-frost/15 bg-surface/10 p-3">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-powder">
            <Navigation className="h-3 w-3" aria-hidden="true" />
            Simulated Route Progress
          </span>
          <strong className="mt-1 block text-frost">
            {route ? `${route.progress.progressPct}% · ${route.status}` : 'No active route'}
          </strong>
          <span className="mt-0.5 block text-[11px] text-powder/80">
            Speed: {vehicle.speedKmph} km/h · Heading: {vehicle.heading}
          </span>
        </div>

        <div className="rounded-xl border border-frost/15 bg-surface/10 p-3">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-powder">
            <AlertTriangle className="h-3 w-3 text-coral" aria-hidden="true" />
            Location Alerts
          </span>
          <strong className="mt-1 block text-frost">{openAlerts.length} active alert(s)</strong>
          <span className="mt-0.5 block text-[11px] text-powder/80">
            ETA: {vehicle.estimatedArrival}
          </span>
        </div>
      </div>

      {vehicle.trackingStatus === 'Offline' || vehicle.trackingStatus === 'Location unavailable' ? (
        <div
          role="note"
          className="mt-3 rounded-xl border border-coral/35 bg-coral/15 px-3 py-2 text-[11px] text-frost"
        >
          <strong>Signal Notice:</strong> Fresh simulated coordinates are unavailable while unit is{' '}
          {vehicle.trackingStatus}. Displaying last known location recorded {vehicle.lastKnownAt}.
        </div>
      ) : null}
    </section>
  );
}
