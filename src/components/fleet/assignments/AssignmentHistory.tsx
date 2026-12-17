import { Link } from 'react-router-dom';
import type { VehicleAssignment } from '@/types/assignment.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface AssignmentHistoryProps {
  assignments: ReadonlyArray<VehicleAssignment>;
  onEndAssignment?: (assignmentId: string) => void;
}

export function AssignmentHistory({
  assignments,
  onEndAssignment,
}: AssignmentHistoryProps): JSX.Element {
  if (assignments.length === 0) {
    return (
      <EmptyState
        title="No assignment records yet"
        description="Vehicle-driver assignment records and historical handovers will appear here."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
              <th className="px-3.5 py-3">Assignment</th>
              <th className="px-3.5 py-3">Vehicle</th>
              <th className="px-3.5 py-3">Driver</th>
              <th className="px-3.5 py-3">Region</th>
              <th className="px-3.5 py-3">Window</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {assignments.map((a) => (
              <tr key={a.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3 font-mono font-bold text-navy">{a.id}</td>
                <td className="px-3.5 py-3">
                  <Link
                    to={`/app/fleet/${a.vehicleId}`}
                    className="font-mono font-semibold text-navy hover:underline"
                  >
                    {a.vehicleReg}
                  </Link>
                </td>
                <td className="px-3.5 py-3">
                  <Link
                    to={`/app/drivers/${a.driverId}`}
                    className="font-semibold text-powder-deep hover:underline"
                  >
                    {a.driverName}
                  </Link>
                </td>
                <td className="px-3.5 py-3 text-navy-muted">{a.region}</td>
                <td className="px-3.5 py-3 font-mono text-navy-muted">
                  {a.startDate} → {a.expectedEndDate}
                </td>
                <td className="px-3.5 py-3">
                  <StatusBadge
                    tone={
                      a.status === 'Active'
                        ? 'success'
                        : a.status === 'Replaced'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {a.status}
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-3 text-right">
                  {a.status === 'Active' && onEndAssignment ? (
                    <button
                      type="button"
                      onClick={() => onEndAssignment(a.id)}
                      className="rounded-lg border border-coral-deep/25 bg-coral-soft/60 px-2.5 py-1 text-[11px] font-bold text-coral-ink hover:bg-coral-soft"
                    >
                      End Assignment
                    </button>
                  ) : (
                    <span className="text-navy-muted">{a.endedAt ?? '—'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
