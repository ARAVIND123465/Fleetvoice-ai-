import { Link } from 'react-router-dom';
import type { ControlTowerShipment } from '@/types/shipment.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface ShipmentDetailDrawerProps {
  shipment: ControlTowerShipment | null;
  onClose: () => void;
}

export function ShipmentDetailDrawer({
  shipment,
  onClose,
}: ShipmentDetailDrawerProps): JSX.Element {
  return (
    <Sheet open={Boolean(shipment)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <SheetContent className="w-[min(440px,95vw)] overflow-y-auto">
        {shipment ? (
          <div className="mt-2 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={
                    shipment.etaRisk === 'High'
                      ? 'coral'
                      : shipment.status === 'Delivered'
                        ? 'success'
                        : 'powder'
                  }
                >
                  {shipment.status} · Risk: {shipment.etaRisk}
                </StatusBadge>
              </div>
              <SheetTitle className="mt-2">{shipment.id}</SheetTitle>
              <SheetDescription>{shipment.customer}</SheetDescription>
            </div>

            <dl className="space-y-3 rounded-2xl border border-navy/10 bg-frost/60 p-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Origin</dt>
                <dd className="font-semibold text-navy">{shipment.origin}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Destination</dt>
                <dd className="font-semibold text-navy">{shipment.destination}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Assigned Vehicle</dt>
                <dd className="font-bold text-navy">{shipment.assignedVehicle}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Driver</dt>
                <dd className="font-semibold text-navy">{shipment.driverName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Cargo Type</dt>
                <dd className="font-semibold text-navy">{shipment.cargoType}</dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-navy/10 pt-2">
                <dt className="text-navy-muted">Promised SLA Window</dt>
                <dd className="font-semibold text-navy">{shipment.slaWindow}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Expected Delivery</dt>
                <dd className="font-bold text-navy">{shipment.expectedDelivery}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-navy-muted">Last Update</dt>
                <dd className="text-navy-muted">{shipment.lastUpdate} (Simulated)</dd>
              </div>
            </dl>

            <Link
              to={`/app/shipments/${shipment.id}`}
              onClick={onClose}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full')}
            >
              Inspect Full Shipment Timeline
            </Link>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
