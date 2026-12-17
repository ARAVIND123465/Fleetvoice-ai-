import { Languages, Phone, Truck, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Driver } from '@/types/driver.types';
import { DocumentExpiryBadge } from '@/components/fleet/vehicles/DocumentExpiryBadge';
import { DriverAvailabilityBadge } from './DriverAvailabilityBadge';

interface DriverCardProps {
  driver: Driver;
  vehicleReg?: string;
}

export function DriverCard({ driver, vehicleReg }: DriverCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between p-4 transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-powder-soft text-navy">
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-navy">{driver.fullName}</h3>
              <p className="font-mono text-[11px] text-navy-muted">
                {driver.driverCode} · {driver.licenseCategory}
              </p>
            </div>
          </div>
          <DriverAvailabilityBadge availability={driver.availability} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-navy/10 pt-3 text-xs">
          <div>
            <dt className="text-[11px] text-navy-muted">Preferred Language</dt>
            <dd className="flex items-center gap-1 font-semibold text-navy">
              <Languages className="h-3 w-3 text-navy-muted" aria-hidden="true" />
              {driver.preferredLanguage}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-navy-muted">Assigned Vehicle</dt>
            <dd className="flex items-center gap-1 font-mono font-semibold text-navy">
              <Truck className="h-3 w-3 text-navy-muted" aria-hidden="true" />
              {vehicleReg ?? 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-navy-muted">License Status</dt>
            <dd className="mt-0.5">
              <DocumentExpiryBadge expiryDate={driver.licenseExpiry} />
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-navy-muted">Last Check-In</dt>
            <dd className="flex items-center gap-1 font-semibold text-navy">
              <Phone className="h-3 w-3 text-navy-muted" aria-hidden="true" />
              <span className="truncate">{driver.lastCheckInAt}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-navy/10 pt-3">
        <Link
          to={`/app/drivers/${driver.id}`}
          className="inline-flex min-h-[32px] items-center rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
        >
          View Driver
        </Link>
        <Link
          to={`/app/drivers/${driver.id}/edit`}
          className="inline-flex min-h-[32px] items-center rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          Edit
        </Link>
        <Link
          to={`/app/fleet/assignments?driverId=${driver.id}`}
          className="inline-flex min-h-[32px] items-center rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          Assign Vehicle
        </Link>
      </div>
    </article>
  );
}
