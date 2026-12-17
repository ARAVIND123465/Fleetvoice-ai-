import { Link } from 'react-router-dom';
import type { GeofenceEvent } from '@/types/geofence.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface GeofenceEventTimelineProps {
  events: ReadonlyArray<GeofenceEvent>;
}

export function GeofenceEventTimeline({ events }: GeofenceEventTimelineProps): JSX.Element {
  if (events.length === 0) {
    return (
      <EmptyState
        title="No geofence events recorded"
        description="Entry, departure, and waiting-threshold events appear as simulated vehicles cross enabled boundaries."
      />
    );
  }

  return (
    <ol className="space-y-3 text-xs" aria-label="Geofence event timeline">
      {events.map((evt) => (
        <li key={evt.id} className="fv-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="font-mono text-navy">{evt.vehicleReg}</strong>
              <StatusBadge
                tone={
                  evt.eventType === 'Unexpected location entry' ||
                  evt.eventType === 'Extended waiting time'
                    ? 'coral'
                    : evt.eventStatus === 'Resolved'
                      ? 'success'
                      : 'powder'
                }
              >
                {evt.eventType}
              </StatusBadge>
              <span className="font-semibold text-navy">{evt.geofenceName}</span>
            </div>
            <span className="font-mono text-navy-muted">{evt.eventTimestamp}</span>
          </div>
          <p className="mt-1.5 text-navy-muted">{evt.operationalAction}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-navy">
            <Link to={`/app/tracking/vehicles/${evt.vehicleId}`} className="hover:underline">
              Track Vehicle
            </Link>
            {evt.tripId ? (
              <Link to={`/app/trips/${evt.tripId}`} className="hover:underline">
                Trip {evt.tripId}
              </Link>
            ) : null}
            {evt.shipmentId ? (
              <Link to={`/app/shipments/${evt.shipmentId}`} className="hover:underline">
                Shipment {evt.shipmentId}
              </Link>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
