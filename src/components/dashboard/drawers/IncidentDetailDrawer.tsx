import { useState } from 'react';
import { Check, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ControlTowerIncident } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const SIMULATED_OPERATORS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.'] as const;

interface IncidentDetailDrawerProps {
  incident: ControlTowerIncident | null;
  onAcknowledge: (incidentId: string) => void;
  onAssignOperator: (incidentId: string, operatorName: string) => void;
  onClose: () => void;
}

export function IncidentDetailDrawer({
  incident,
  onAcknowledge,
  onAssignOperator,
  onClose,
}: IncidentDetailDrawerProps): JSX.Element {
  const [selectedOp, setSelectedOp] = useState<string>(SIMULATED_OPERATORS[0]);

  return (
    <Sheet open={Boolean(incident)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <SheetContent className="w-[min(460px,95vw)] overflow-y-auto">
        {incident ? (
          <div className="mt-2 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={
                    incident.severity === 'Critical' || incident.severity === 'High'
                      ? 'coral'
                      : 'powder'
                  }
                >
                  {incident.severity} Severity
                </StatusBadge>
                <StatusBadge tone={incident.status === 'Resolved' ? 'success' : 'navy'}>
                  {incident.status}
                </StatusBadge>
              </div>
              <SheetTitle className="mt-2">
                {incident.id} · {incident.category}
              </SheetTitle>
              <SheetDescription>
                Reported {incident.reportedTime} · Vehicle {incident.vehicleRef} · Shipment{' '}
                {incident.shipmentRef}
              </SheetDescription>
            </div>

            <div className="rounded-2xl border border-navy/10 bg-frost/60 p-4 text-xs">
              <strong className="block text-navy">Incident Summary (Simulated)</strong>
              <p className="mt-1 leading-relaxed text-navy-muted">{incident.summary}</p>
              <div className="mt-3 border-t border-navy/10 pt-2.5">
                <span className="text-navy-muted">Recommended Next Action:</span>
                <p className="mt-0.5 font-semibold text-navy">{incident.recommendedNextAction}</p>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-navy/10 bg-surface p-4">
              <strong className="block text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                Simulated Incident Actions
              </strong>

              {incident.status === 'Open' ? (
                <button
                  type="button"
                  onClick={() => onAcknowledge(incident.id)}
                  className="btn-primary w-full gap-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Acknowledge Incident (Simulated)
                </button>
              ) : (
                <div className="rounded-xl bg-powder-soft/50 px-3 py-2 text-xs font-semibold text-navy">
                  Status: {incident.status} · Assigned to {incident.assignedOperator}
                </div>
              )}

              <div className="space-y-2 border-t border-navy/10 pt-3">
                <label
                  htmlFor="assign-operator-select"
                  className="block text-xs font-semibold text-navy"
                >
                  Assign Operator (Frontend Simulation)
                </label>
                <div className="flex gap-2">
                  <select
                    id="assign-operator-select"
                    value={selectedOp}
                    onChange={(e) => setSelectedOp(e.target.value)}
                    className="min-h-[38px] flex-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
                  >
                    {SIMULATED_OPERATORS.map((op) => (
                      <option key={op} value={op}>
                        {op}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onAssignOperator(incident.id, selectedOp)}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'shrink-0 gap-1.5',
                    )}
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Assign
                  </button>
                </div>
              </div>
            </div>

            <Link
              to={`/app/incidents/${incident.id}`}
              onClick={onClose}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full')}
            >
              Inspect Full Incident &amp; Recovery →
            </Link>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
