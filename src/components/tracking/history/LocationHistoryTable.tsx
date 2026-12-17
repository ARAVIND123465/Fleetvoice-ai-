import { AlertCircle } from 'lucide-react';
import type { LocationHistoryPoint } from '@/types/tracking.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface LocationHistoryTableProps {
  points: ReadonlyArray<LocationHistoryPoint>;
}

export function LocationHistoryTable({ points }: LocationHistoryTableProps): JSX.Element {
  if (points.length === 0) {
    return (
      <EmptyState
        title="No historical tracking points match"
        description="Adjust vehicle, trip, date, or event type filters to inspect historical logs."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
              <th className="px-3.5 py-3">Timestamp</th>
              <th className="px-3.5 py-3">Location / Coordinates</th>
              <th className="px-3.5 py-3">Event Type</th>
              <th className="px-3.5 py-3">Speed</th>
              <th className="px-3.5 py-3">Operational Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {points.map((pt) => (
              <tr key={pt.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3 font-mono font-bold text-navy">{pt.timestamp}</td>
                <td className="px-3.5 py-3">
                  <strong className="block text-navy">{pt.locationLabel}</strong>
                  <span className="font-mono text-[11px] text-navy-muted">
                    {pt.dataMissing
                      ? 'Location telemetry signal gap (not inferred as driver stop/unsafe)'
                      : `Schematic (${pt.x}, ${pt.y})`}
                  </span>
                </td>
                <td className="px-3.5 py-3">
                  <StatusBadge
                    tone={
                      pt.eventType === 'Breakdown' || pt.eventType === 'Deviation'
                        ? 'coral'
                        : pt.dataMissing
                          ? 'powder'
                          : 'navy'
                    }
                  >
                    {pt.eventType}
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-3 font-mono text-navy">
                  {pt.dataMissing ? 'Unknown' : `${pt.speedKmph} km/h`}
                </td>
                <td className="px-3.5 py-3 text-navy-muted">
                  {pt.dataMissing ? (
                    <span className="inline-flex items-center gap-1 font-medium text-navy">
                      <AlertCircle className="h-3.5 w-3.5 text-powder-deep" aria-hidden="true" />
                      {pt.exceptionNote}
                    </span>
                  ) : (
                    (pt.exceptionNote ?? 'Nominal corridor progression')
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
