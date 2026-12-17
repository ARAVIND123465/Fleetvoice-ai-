import { ArrowLeft, Pencil, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Driver } from '@/types/driver.types';
import { DriverAvailabilityBadge } from './DriverAvailabilityBadge';

interface DriverDetailHeaderProps {
  driver: Driver;
  vehicleReg?: string;
}

export function DriverDetailHeader({ driver, vehicleReg }: DriverDetailHeaderProps): JSX.Element {
  return (
    <div className="fv-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              {driver.driverCode} · {driver.licenseCategory}
            </span>
            <DriverAvailabilityBadge availability={driver.availability} />
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-navy sm:text-3xl">
            {driver.fullName}
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            Preferred Voice Language:{' '}
            <strong className="text-navy">{driver.preferredLanguage}</strong> · Home Depot:{' '}
            {driver.homeDepot} · Vehicle:{' '}
            <strong className="font-mono text-navy">{vehicleReg ?? 'Unassigned'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/drivers"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Drivers
          </Link>
          <Link
            to={`/app/fleet/assignments?driverId=${driver.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            Assign Vehicle
          </Link>
          <Link to={`/app/drivers/${driver.id}/edit`} className="btn-primary gap-1.5 text-xs">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Driver
          </Link>
        </div>
      </div>
    </div>
  );
}
