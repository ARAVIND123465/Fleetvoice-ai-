import { MapPin, Truck, User, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Vehicle } from '@/types/fleet.types';
import { VehicleStatusBadge } from './VehicleStatusBadge';

interface VehicleCardProps {
  vehicle: Vehicle;
  driverName?: string;
}

export function VehicleCard({ vehicle, driverName }: VehicleCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between p-4 transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-powder-soft text-navy">
              <Truck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-mono text-sm font-bold text-navy">
                {vehicle.registrationNumber}
              </h3>
              <p className="text-xs text-navy-muted">{vehicle.displayName}</p>
            </div>
          </div>
          <VehicleStatusBadge status={vehicle.status} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-navy/10 pt-3 text-xs">
          <div>
            <dt className="text-[11px] font-medium text-navy-muted">Class &amp; Ownership</dt>
            <dd className="font-semibold text-navy">
              {vehicle.vehicleType} · {vehicle.ownershipType}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-navy-muted">Driver</dt>
            <dd className="flex items-center gap-1 font-semibold text-navy">
              <User className="h-3 w-3 text-navy-muted" aria-hidden="true" />
              {driverName ?? 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-navy-muted">Location</dt>
            <dd className="flex items-center gap-1 font-semibold text-navy">
              <MapPin className="h-3 w-3 text-navy-muted" aria-hidden="true" />
              <span className="truncate">{vehicle.currentLocation}</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-navy-muted">Odometer &amp; Service</dt>
            <dd className="flex items-center gap-1 font-semibold text-navy">
              <Wrench className="h-3 w-3 text-navy-muted" aria-hidden="true" />
              {vehicle.odometerKm.toLocaleString()} km
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-3">
        <Link
          to={`/app/fleet/${vehicle.id}`}
          className="inline-flex min-h-[32px] items-center rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
        >
          View Details
        </Link>
        <Link
          to={`/app/fleet/${vehicle.id}/edit`}
          className="inline-flex min-h-[32px] items-center rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          Edit
        </Link>
        <Link
          to={`/app/fleet/assignments?vehicleId=${vehicle.id}`}
          className="inline-flex min-h-[32px] items-center rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          Assign Driver
        </Link>
      </div>
    </article>
  );
}
