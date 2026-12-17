import { MapPin, Navigation, Truck, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ControlTowerVehicle } from '@/types/fleet.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface VehicleDetailDrawerProps {
  vehicle: ControlTowerVehicle | null;
  onClose: () => void;
}

export function VehicleDetailDrawer({ vehicle, onClose }: VehicleDetailDrawerProps): JSX.Element {
  return (
    <Sheet open={Boolean(vehicle)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <SheetContent className="w-[min(440px,95vw)] overflow-y-auto">
        {vehicle ? (
          <div className="mt-2 space-y-5">
            <div>
              <StatusBadge
                tone={
                  vehicle.status === 'Breakdown' || vehicle.status === 'Delayed'
                    ? 'coral'
                    : vehicle.status === 'Delivery completed'
                      ? 'success'
                      : 'powder'
                }
              >
                {vehicle.status} · Simulated
              </StatusBadge>
              <SheetTitle className="mt-2">{vehicle.registrationNumber}</SheetTitle>
              <SheetDescription>{vehicle.vehicleClass}</SheetDescription>
            </div>

            <dl className="space-y-3 rounded-2xl border border-navy/10 bg-frost/60 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-navy-muted">
                  <User className="h-3.5 w-3.5" aria-hidden="true" /> Driver
                </dt>
                <dd className="font-bold text-navy">{vehicle.driverName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-navy-muted">
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" /> Shipment ID
                </dt>
                <dd className="font-bold text-navy">{vehicle.shipmentId}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-navy-muted">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Location (Simulated)
                </dt>
                <dd className="font-semibold text-navy">{vehicle.currentLocation}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-navy-muted">
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" /> Destination
                </dt>
                <dd className="font-semibold text-navy">{vehicle.destination}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-2">
                <dt className="text-navy-muted">Estimated Arrival</dt>
                <dd className="font-bold text-navy">{vehicle.estimatedArrival}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-navy-muted">Simulated Speed</dt>
                <dd className="font-semibold text-navy">{vehicle.speedKmph} km/h</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-navy-muted">Last Update</dt>
                <dd className="text-navy-muted">{vehicle.lastUpdate}</dd>
              </div>
            </dl>

            <div className="rounded-xl border border-navy/10 bg-surface p-3.5 text-xs text-navy-muted">
              Coordinates and route status are illustrative frontend simulations and not connected
              to live telematics or GPS APIs.
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to={`/app/fleet/${vehicle.id}`}
                onClick={onClose}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'flex-1')}
              >
                Vehicle Profile
              </Link>
              <Link
                to={`/app/tracking/vehicles/${vehicle.id}`}
                onClick={onClose}
                className="btn-primary flex-1 text-xs"
              >
                Open Live Tracking
              </Link>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
