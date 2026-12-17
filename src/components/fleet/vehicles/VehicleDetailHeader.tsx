import { ArrowLeft, Pencil, UserPlus, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Vehicle } from '@/types/fleet.types';
import { VehicleStatusBadge } from './VehicleStatusBadge';

interface VehicleDetailHeaderProps {
  vehicle: Vehicle;
  assignedDriverName?: string;
}

export function VehicleDetailHeader({
  vehicle,
  assignedDriverName,
}: VehicleDetailHeaderProps): JSX.Element {
  return (
    <div className="fv-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              {vehicle.id} · {vehicle.vehicleType}
            </span>
            <VehicleStatusBadge status={vehicle.status} />
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-navy sm:text-3xl">
            {vehicle.registrationNumber} — {vehicle.displayName}
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            {vehicle.manufacturer} {vehicle.model} ({vehicle.manufacturingYear}) ·{' '}
            {vehicle.loadCapacity} {vehicle.capacityUnit} · {vehicle.homeDepot} · Driver:{' '}
            <strong className="text-navy">{assignedDriverName ?? 'Unassigned'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/fleet"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Vehicles
          </Link>
          <Link
            to={`/app/fleet/assignments?vehicleId=${vehicle.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Assign Driver
          </Link>
          <Link
            to={`/app/fleet/maintenance?vehicleId=${vehicle.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            Maintenance
          </Link>
          <Link to={`/app/fleet/${vehicle.id}/edit`} className="btn-primary gap-1.5 text-xs">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Vehicle
          </Link>
        </div>
      </div>
    </div>
  );
}
