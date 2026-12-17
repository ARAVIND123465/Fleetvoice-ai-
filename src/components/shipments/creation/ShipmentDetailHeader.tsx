import { ArrowLeft, ClipboardCheck, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Shipment } from '@/types/shipment.types';
import { ETARiskBadge } from '../management/ETARiskBadge';
import { ShipmentStatusBadge } from '../management/ShipmentStatusBadge';

interface ShipmentDetailHeaderProps {
  shipment: Shipment;
}

export function ShipmentDetailHeader({ shipment }: ShipmentDetailHeaderProps): JSX.Element {
  return (
    <div className="fv-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              {shipment.id} · {shipment.category} · {shipment.priority}
            </span>
            <ShipmentStatusBadge status={shipment.status} />
            <ETARiskBadge risk={shipment.eta.riskLevel} />
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-navy sm:text-3xl">
            {shipment.origin} → {shipment.destination}
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            Customer: <strong className="text-navy">{shipment.customerName}</strong> · Vehicle:{' '}
            <strong className="font-mono text-navy">
              {shipment.assignedVehicleReg ?? 'Unassigned'}
            </strong>{' '}
            · Driver: <strong className="text-navy">{shipment.assignedDriverName ?? 'None'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/shipments"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Shipments
          </Link>
          <Link
            to={`/app/shipments/${shipment.id}/delivery`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Delivery POD
          </Link>
          <Link to={`/app/shipments/${shipment.id}/edit`} className="btn-primary gap-1.5 text-xs">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Shipment
          </Link>
        </div>
      </div>
    </div>
  );
}
