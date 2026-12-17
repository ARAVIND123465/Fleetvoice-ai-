import { CheckCircle2, Eye, Pencil, Route, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Trip } from '@/types/trip.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface TripTableProps {
  trips: ReadonlyArray<Trip>;
  onCompleteTrip: (tripId: string) => void;
  onCancelTrip: (tripId: string) => void;
}

export function TripTable({ trips, onCompleteTrip, onCancelTrip }: TripTableProps): JSX.Element {
  if (trips.length === 0) {
    return (
      <EmptyState
        title="No simulated trips match"
        description="Create a new simulated multi-stop trip or clear filters."
        action={
          <Link to="/app/trips/create" className="btn-primary text-xs">
            Create Trip
          </Link>
        }
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
              <th className="px-3.5 py-3">Trip ID &amp; Name</th>
              <th className="px-3.5 py-3">Vehicle &amp; Driver</th>
              <th className="px-3.5 py-3">Illustrative Corridor</th>
              <th className="px-3.5 py-3">Stops &amp; Shipments</th>
              <th className="px-3.5 py-3">Schedule</th>
              <th className="px-3.5 py-3">Status &amp; Progress</th>
              <th className="px-3.5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {trips.map((t) => (
              <tr key={t.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3">
                  <Link
                    to={`/app/trips/${t.id}`}
                    className="flex items-center gap-1.5 font-mono font-bold text-navy hover:underline"
                  >
                    <Route className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
                    {t.id}
                  </Link>
                  <span className="mt-0.5 block font-semibold text-navy">{t.tripName}</span>
                </td>
                <td className="px-3.5 py-3">
                  <div className="font-mono font-semibold text-navy">
                    {t.assignedVehicleReg ?? 'Unassigned'}
                  </div>
                  <div className="text-[11px] text-navy-muted">
                    {t.assignedDriverName ?? 'Unassigned driver'}
                  </div>
                </td>
                <td className="px-3.5 py-3 text-navy-muted">
                  <div>
                    {t.origin} → {t.destination}
                  </div>
                  <span className="text-[11px]">~{t.estimatedDistanceKm} km (Illustrative)</span>
                </td>
                <td className="px-3.5 py-3 text-navy">
                  <div>{t.stops.length} stops</div>
                  <div className="font-mono text-[11px] text-navy-muted">
                    {t.shipmentIds.length > 0 ? t.shipmentIds.join(', ') : 'No shipments linked'}
                  </div>
                </td>
                <td className="px-3.5 py-3 font-mono text-navy-muted">
                  <div>Dep: {t.departureTime}</div>
                  <div>ETA: {t.expectedArrival}</div>
                </td>
                <td className="px-3.5 py-3">
                  <StatusBadge
                    tone={
                      t.status === 'Completed'
                        ? 'success'
                        : t.status === 'Delayed' || t.status === 'Interrupted'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {t.status} · {t.progressPct}%
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      to={`/app/trips/${t.id}`}
                      aria-label={`View trip ${t.id}`}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to={`/app/trips/${t.id}/edit`}
                      aria-label={`Edit trip ${t.id}`}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {t.status !== 'Completed' && t.status !== 'Cancelled' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onCompleteTrip(t.id)}
                          aria-label={`Complete trip ${t.id}`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-success/25 bg-success-soft text-success"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelTrip(t.id)}
                          aria-label={`Cancel trip ${t.id}`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-coral-deep/25 bg-coral-soft text-coral-ink"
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
  );
}
