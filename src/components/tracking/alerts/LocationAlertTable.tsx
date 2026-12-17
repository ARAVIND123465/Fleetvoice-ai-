import { useState } from 'react';
import { Check, Eye, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { LocationAlert } from '@/types/locationAlert.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LocationAlertDrawer } from './LocationAlertDrawer';

const OPERATORS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.'] as const;

interface LocationAlertTableProps {
  alerts: ReadonlyArray<LocationAlert>;
  onAcknowledge: (alertId: string) => void;
  onAssignOperator: (alertId: string, operatorName: string) => void;
  onResolve: (alertId: string) => void;
  onDismiss: (alertId: string) => void;
}

export function LocationAlertTable({
  alerts,
  onAcknowledge,
  onAssignOperator,
  onResolve,
  onDismiss,
}: LocationAlertTableProps): JSX.Element {
  const [selectedAlert, setSelectedAlert] = useState<LocationAlert | null>(null);
  const [confirmResolveTarget, setConfirmResolveTarget] = useState<LocationAlert | null>(null);

  if (alerts.length === 0) {
    return (
      <EmptyState
        title="No location alerts match"
        description="Adjust severity or status filters to inspect workspace location exceptions."
      />
    );
  }

  return (
    <>
      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
                <th className="px-3.5 py-3">Alert ID &amp; Category</th>
                <th className="px-3.5 py-3">Vehicle &amp; Driver</th>
                <th className="px-3.5 py-3">Location &amp; Reason</th>
                <th className="px-3.5 py-3">Severity</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3">Operator</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {alerts.map((a) => (
                <tr key={a.id} className="hover:bg-frost/50">
                  <td className="px-3.5 py-3">
                    <strong className="font-mono text-navy">{a.id}</strong>
                    <div className="font-semibold text-navy">{a.category}</div>
                    <span className="text-[11px] text-navy-muted">{a.timestamp}</span>
                  </td>
                  <td className="px-3.5 py-3">
                    <Link
                      to={`/app/tracking/vehicles/${a.vehicleId}`}
                      className="font-mono font-bold text-powder-deep hover:underline"
                    >
                      {a.vehicleReg}
                    </Link>
                    <div className="text-navy-muted">{a.driverName}</div>
                    {a.shipmentId ? (
                      <div className="font-mono text-[11px] text-navy">{a.shipmentId}</div>
                    ) : null}
                  </td>
                  <td className="max-w-[300px] px-3.5 py-3">
                    <strong className="block text-navy">{a.locationLabel}</strong>
                    <span className="text-navy-muted">{a.reason}</span>
                  </td>
                  <td className="px-3.5 py-3">
                    <StatusBadge
                      tone={
                        a.severity === 'Critical' || a.severity === 'High'
                          ? 'coral'
                          : a.severity === 'Informational'
                            ? 'powder'
                            : 'navy'
                      }
                    >
                      {a.severity}
                    </StatusBadge>
                  </td>
                  <td className="px-3.5 py-3">
                    <StatusBadge
                      tone={
                        a.status === 'Resolved'
                          ? 'success'
                          : a.status === 'New' || a.status === 'Escalated'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {a.status}
                    </StatusBadge>
                  </td>
                  <td className="px-3.5 py-3">
                    <select
                      aria-label={`Assign operator for ${a.id}`}
                      value={a.assignedOperator}
                      onChange={(e) => onAssignOperator(a.id, e.target.value)}
                      className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
                    >
                      <option value="Unassigned">Unassigned</option>
                      {OPERATORS.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAlert(a)}
                        aria-label={`Inspect alert ${a.id}`}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {a.status === 'New' ? (
                        <button
                          type="button"
                          onClick={() => onAcknowledge(a.id)}
                          className="rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                        >
                          Acknowledge
                        </button>
                      ) : null}
                      {a.status !== 'Resolved' && a.status !== 'Dismissed' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmResolveTarget(a)}
                            aria-label={`Resolve alert ${a.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-success/25 bg-success-soft px-2 py-1 text-[11px] font-semibold text-success"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismiss(a.id)}
                            aria-label={`Dismiss alert ${a.id}`}
                            className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy-muted hover:text-coral-deep"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <LocationAlertDrawer
        alert={selectedAlert ? (alerts.find((item) => item.id === selectedAlert.id) ?? null) : null}
        onClose={() => setSelectedAlert(null)}
        onAcknowledge={onAcknowledge}
        onRequestResolve={(item) => setConfirmResolveTarget(item)}
        onDismiss={(id) => {
          onDismiss(id);
          setSelectedAlert(null);
        }}
      />

      <Dialog
        open={confirmResolveTarget !== null}
        onOpenChange={(open) => !open && setConfirmResolveTarget(null)}
      >
        <DialogContent>
          <DialogTitle>Confirm Alert Resolution</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-navy-muted">
            {confirmResolveTarget
              ? `Confirm marking simulated ${confirmResolveTarget.severity} alert ${confirmResolveTarget.id} (${confirmResolveTarget.category} on ${confirmResolveTarget.vehicleReg}) as Resolved?`
              : ''}
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResolveTarget(null)}
              className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!confirmResolveTarget) return;
                onResolve(confirmResolveTarget.id);
                setConfirmResolveTarget(null);
              }}
              className="btn-primary text-xs"
            >
              Confirm Resolution
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
