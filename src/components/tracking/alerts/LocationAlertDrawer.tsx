import { Link } from 'react-router-dom';
import type { LocationAlert } from '@/types/locationAlert.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

interface LocationAlertDrawerProps {
  alert: LocationAlert | null;
  onClose: () => void;
  onAcknowledge: (alertId: string) => void;
  onRequestResolve: (alert: LocationAlert) => void;
  onDismiss: (alertId: string) => void;
}

export function LocationAlertDrawer({
  alert,
  onClose,
  onAcknowledge,
  onRequestResolve,
  onDismiss,
}: LocationAlertDrawerProps): JSX.Element {
  return (
    <Sheet open={Boolean(alert)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-[min(460px,95vw)] overflow-y-auto">
        {alert ? (
          <div className="mt-2 space-y-4 text-xs">
            <div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge
                  tone={
                    alert.severity === 'Critical' || alert.severity === 'High' ? 'coral' : 'powder'
                  }
                >
                  {alert.severity} · {alert.status}
                </StatusBadge>
              </div>
              <SheetTitle className="mt-2">
                {alert.id} · {alert.category}
              </SheetTitle>
              <SheetDescription>
                Vehicle {alert.vehicleReg} · Driver {alert.driverName}
              </SheetDescription>
            </div>

            <div className="space-y-2 rounded-2xl border border-navy/10 bg-frost/80 p-3.5">
              <div>
                <strong className="text-navy">Location:</strong> {alert.locationLabel}
              </div>
              <div>
                <strong className="text-navy">Reason:</strong> {alert.reason}
              </div>
              <div>
                <strong className="text-navy">Suggested Next Action:</strong>{' '}
                {alert.suggestedNextAction}
              </div>
              <div>
                <strong className="text-navy">Assigned Operator:</strong> {alert.assignedOperator}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {alert.status === 'New' ? (
                <button
                  type="button"
                  onClick={() => onAcknowledge(alert.id)}
                  className="btn-primary text-xs"
                >
                  Acknowledge Alert
                </button>
              ) : null}
              {alert.status !== 'Resolved' && alert.status !== 'Dismissed' ? (
                <>
                  <button
                    type="button"
                    onClick={() => onRequestResolve(alert)}
                    className="rounded-xl border border-success/30 bg-success-soft px-3 py-2 font-semibold text-success"
                  >
                    Resolve Alert
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismiss(alert.id)}
                    className="rounded-xl border border-navy/15 bg-frost px-3 py-2 font-semibold text-navy"
                  >
                    Dismiss
                  </button>
                </>
              ) : null}
              <Link
                to={`/app/tracking/vehicles/${alert.vehicleId}`}
                onClick={onClose}
                className="rounded-xl border border-navy/15 bg-surface px-3 py-2 font-semibold text-navy"
              >
                Track Vehicle
              </Link>
              <Link
                to={
                  alert.incidentRef
                    ? `/app/incidents/${alert.incidentRef}`
                    : '/app/incidents/create'
                }
                onClick={onClose}
                className="rounded-xl border border-navy/15 bg-frost px-3 py-2 font-semibold text-navy"
              >
                {alert.incidentRef ? `Inspect ${alert.incidentRef}` : 'Report Incident'}
              </Link>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
