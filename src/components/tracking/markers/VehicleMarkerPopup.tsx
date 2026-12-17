import { Crosshair, ExternalLink, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { VehicleLocation } from '@/types/tracking.types';
import { TrackingFreshnessBadge, TrackingStatusBadge } from '../vehicles/TrackingFreshnessBadge';

interface VehicleMarkerPopupProps {
  vehicle: VehicleLocation;
  onCenterOnMap: (vehicleId: string) => void;
}

export function VehicleMarkerPopup({
  vehicle,
  onCenterOnMap,
}: VehicleMarkerPopupProps): JSX.Element {
  return (
    <div className="rounded-2xl border border-navy/15 bg-frost/85 p-3.5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy/10 pb-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <strong className="font-mono text-sm text-navy">{vehicle.registrationNumber}</strong>
            <TrackingStatusBadge status={vehicle.trackingStatus} />
            <TrackingFreshnessBadge freshness={vehicle.freshness} />
          </div>
          <p className="mt-0.5 text-navy-muted">
            {vehicle.vehicleCategory} · Driver: {vehicle.driverName} · Shipment:{' '}
            {vehicle.shipmentId ?? 'None'} · Trip: {vehicle.tripId ?? 'None'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onCenterOnMap(vehicle.vehicleId)}
            className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            Center
          </button>
          <Link
            to={`/app/tracking/vehicles/${vehicle.vehicleId}`}
            className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 font-semibold text-frost hover:bg-navy-mid"
          >
            <span>Track Vehicle</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <span className="block text-[10px] font-bold uppercase text-navy-muted">
            {vehicle.sourceKind}
          </span>
          <strong className="text-navy">{vehicle.currentLocationLabel}</strong>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase text-navy-muted">
            Speed &amp; Heading
          </span>
          <strong className="inline-flex items-center gap-1 text-navy">
            <Navigation className="h-3 w-3 text-navy-muted" aria-hidden="true" />
            {vehicle.speedKmph} km/h · {vehicle.heading}
          </strong>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase text-navy-muted">
            Last Known Update
          </span>
          <strong className="text-navy">{vehicle.lastKnownAt}</strong>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase text-navy-muted">
            Estimated Arrival
          </span>
          <strong className="text-navy">{vehicle.estimatedArrival}</strong>
        </div>
      </div>
    </div>
  );
}
