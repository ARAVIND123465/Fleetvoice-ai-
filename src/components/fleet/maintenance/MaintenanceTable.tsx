import { CheckCircle2, Play, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MaintenanceRecord, MaintenanceStatus } from '@/types/maintenance.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface MaintenanceTableProps {
  records: ReadonlyArray<MaintenanceRecord>;
  onUpdateStatus: (recordId: string, status: MaintenanceStatus) => void;
  onCompleteMaintenance: (recordId: string) => void;
  onApproveRoadworthy: (recordId: string) => void;
}

export function MaintenanceTable({
  records,
  onUpdateStatus,
  onCompleteMaintenance,
  onApproveRoadworthy,
}: MaintenanceTableProps): JSX.Element {
  if (records.length === 0) {
    return (
      <EmptyState
        title="No maintenance orders match this filter"
        description="Schedule a new simulated inspection or switch status tabs."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
              <th className="px-3.5 py-3">ID &amp; Vehicle</th>
              <th className="px-3.5 py-3">Category &amp; Scope</th>
              <th className="px-3.5 py-3">Schedule</th>
              <th className="px-3.5 py-3">Cost (Est / Final)</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3">Roadworthy Sign-off</th>
              <th className="px-3.5 py-3 text-right">Workflow Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {records.map((m) => (
              <tr key={m.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3">
                  <strong className="font-mono text-navy">{m.id}</strong>
                  <div>
                    <Link
                      to={`/app/fleet/${m.vehicleId}`}
                      className="font-mono text-[11px] font-semibold text-powder-deep hover:underline"
                    >
                      {m.vehicleReg}
                    </Link>
                  </div>
                </td>
                <td className="px-3.5 py-3">
                  <strong className="block font-semibold text-navy">{m.category}</strong>
                  <span className="text-[11px] text-navy-muted">{m.description}</span>
                  {m.relatedIncidentId ? (
                    <span className="mt-0.5 block font-mono text-[10px] font-bold text-coral-deep">
                      Linked Incident: {m.relatedIncidentId}
                    </span>
                  ) : null}
                </td>
                <td className="px-3.5 py-3 font-mono text-navy-muted">
                  <div>Sched: {m.scheduledDate}</div>
                  {m.completionDate ? <div>Done: {m.completionDate}</div> : null}
                </td>
                <td className="px-3.5 py-3 font-mono text-navy">
                  ₹{m.estimatedCostInr.toLocaleString()}
                  {m.finalCostInr !== undefined ? ` / ₹${m.finalCostInr.toLocaleString()}` : ''}
                </td>
                <td className="px-3.5 py-3">
                  <StatusBadge
                    tone={
                      m.status === 'Completed'
                        ? 'success'
                        : m.status === 'Overdue' || m.status === 'In progress'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {m.status}
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-3">
                  {m.operatorRoadworthyReviewed ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Cleared ({m.reviewedBy})
                    </span>
                  ) : (
                    <span className="text-navy-muted">Operator review required</span>
                  )}
                </td>
                <td className="px-3.5 py-3 text-right">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {(m.status === 'Scheduled' || m.status === 'Overdue') && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(m.id, 'In progress')}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Start
                      </button>
                    )}
                    {m.status === 'In progress' && (
                      <button
                        type="button"
                        onClick={() => onCompleteMaintenance(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Complete Service
                      </button>
                    )}
                    {m.status === 'Completed' && !m.operatorRoadworthyReviewed && (
                      <button
                        type="button"
                        onClick={() => onApproveRoadworthy(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-coral px-2.5 py-1 text-[11px] font-bold text-navy hover:bg-coral-soft"
                      >
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        Approve Roadworthy
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
