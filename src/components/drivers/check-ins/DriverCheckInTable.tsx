import { AlertTriangle, MessageSquare, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DriverCheckIn } from '@/types/driver.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface DriverCheckInTableProps {
  checkIns: ReadonlyArray<DriverCheckIn>;
}

export function DriverCheckInTable({ checkIns }: DriverCheckInTableProps): JSX.Element {
  if (checkIns.length === 0) {
    return (
      <EmptyState
        title="No simulated check-ins match"
        description="Trigger a simulated driver voice check-in or change status filters."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
              <th className="px-3.5 py-3">Driver &amp; Language</th>
              <th className="px-3.5 py-3">Vehicle &amp; Shipment</th>
              <th className="px-3.5 py-3">Location &amp; Safety</th>
              <th className="px-3.5 py-3">Vehicle Condition</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3">Reported Summary</th>
              <th className="px-3.5 py-3">Timestamp &amp; Agent</th>
              <th className="px-3.5 py-3 text-right">Linked Records</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {checkIns.map((c) => (
              <tr key={c.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3">
                  <Link
                    to={`/app/drivers/${c.driverId}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {c.driverName}
                  </Link>
                  <div className="text-[11px] text-navy-muted">{c.language}</div>
                </td>
                <td className="px-3.5 py-3 font-mono">
                  <div className="font-semibold text-navy">{c.vehicleReg}</div>
                  <div className="text-[11px] text-navy-muted">{c.shipmentId}</div>
                </td>
                <td className="px-3.5 py-3">
                  <div className="font-medium text-navy">{c.reportedLocation}</div>
                  {c.driverSafelyParkedConfirmed ? (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-success">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Safely parked confirmed
                    </span>
                  ) : null}
                </td>
                <td className="px-3.5 py-3 text-navy-muted">{c.reportedVehicleCondition}</td>
                <td className="px-3.5 py-3">
                  <StatusBadge
                    tone={
                      c.reportedShipmentStatus === 'Normal'
                        ? 'success'
                        : c.reportedShipmentStatus === 'Mechanical issue'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {c.reportedShipmentStatus}
                  </StatusBadge>
                </td>
                <td className="max-w-[260px] px-3.5 py-3 text-navy-muted">{c.reportedIssue}</td>
                <td className="px-3.5 py-3">
                  <div className="font-semibold text-navy">{c.timestamp}</div>
                  <div className="text-[11px] text-navy-muted">{c.voiceAgentName}</div>
                </td>
                <td className="px-3.5 py-3 text-right">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <Link
                      to={`/app/conversations/${c.conversationId}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                    >
                      <MessageSquare className="h-3 w-3" aria-hidden="true" />
                      Transcript
                    </Link>
                    {c.incidentId ? (
                      <Link
                        to="/app/incidents"
                        className="inline-flex items-center gap-1 rounded-lg border border-coral-deep/25 bg-coral-soft/60 px-2.5 py-1 text-[11px] font-bold text-coral-ink hover:bg-coral-soft"
                      >
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {c.incidentId}
                      </Link>
                    ) : null}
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
