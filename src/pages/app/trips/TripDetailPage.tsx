import { useMemo } from 'react';
import { ArrowLeft, Pencil, PhoneCall } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { useDriversStore } from '@/stores/drivers.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TripManifest } from '@/components/trips/TripManifest';
import { TripStopEditor } from '@/components/trips/TripStopEditor';

export default function TripDetailPage(): JSX.Element {
  const { tripId } = useParams<{ tripId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  const trip = useTripsStore((s) =>
    s.trips.find((t) => t.id === tripId && t.workspaceId === activeWorkspace.id),
  );
  const addStopToTrip = useTripsStore((s) => s.addStopToTrip);
  const reorderTripStop = useTripsStore((s) => s.reorderTripStop);
  const updateStopStatus = useTripsStore((s) => s.updateStopStatus);

  const shipments = useShipmentsStore((s) => s.shipments);
  const checkIns = useDriversStore((s) => s.checkIns);

  const manifestShipments = useMemo(
    () => shipments.filter((s) => trip?.shipmentIds.includes(s.id)),
    [shipments, trip?.shipmentIds],
  );

  const relatedCheckIns = useMemo(
    () =>
      checkIns.filter(
        (c) => c.workspaceId === activeWorkspace.id && c.driverId === trip?.assignedDriverId,
      ),
    [checkIns, activeWorkspace.id, trip?.assignedDriverId],
  );

  const relatedIncidents = useMemo(
    () =>
      MOCK_CONTROL_TOWER_INCIDENTS.filter(
        (inc) =>
          inc.workspaceId === activeWorkspace.id &&
          ((trip?.assignedVehicleReg && inc.vehicleRef === trip.assignedVehicleReg) ||
            trip?.shipmentIds.includes(inc.shipmentRef)),
      ),
    [activeWorkspace.id, trip],
  );

  if (!trip) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated trip not found"
          description="The requested trip ID does not exist in the active workspace."
          action={
            <Link to="/app/trips" className="btn-primary text-xs">
              Back to Trips
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`Trip Detail · ${trip.id}`}
        title={trip.tripName}
        description={`${trip.origin} → ${trip.destination} (~${trip.estimatedDistanceKm} km illustrative) · Vehicle: ${trip.assignedVehicleReg ?? 'Unassigned'} · Driver: ${trip.assignedDriverName ?? 'Unassigned'}`}
        badgeLabel={`${trip.status} · ${trip.progressPct}%`}
        badgeTone={trip.status === 'Delayed' || trip.status === 'Interrupted' ? 'coral' : 'powder'}
        actions={
          <>
            <Link
              to="/app/trips"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Trips
            </Link>
            <Link to={`/app/trips/${trip.id}/edit`} className="btn-primary gap-1.5 text-xs">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Trip
            </Link>
          </>
        }
      />

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-navy">
          Planned Stop Sequence &amp; Handling Status
        </h2>
        <TripStopEditor
          stops={trip.stops}
          onAddStop={(params) => addStopToTrip({ tripId: trip.id, ...params })}
          onReorderStop={(idx, dir) => reorderTripStop(trip.id, idx, dir)}
          onUpdateStopStatus={(params) => updateStopStatus({ tripId: trip.id, ...params })}
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-navy">Shipment Manifest</h2>
        <TripManifest shipments={manifestShipments} />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card space-y-3 p-5 text-xs">
          <h2 className="font-display text-lg font-semibold text-navy">
            Trip Activity Timeline &amp; Voice Check-ins
          </h2>
          <ul className="space-y-2">
            {trip.activityNotes.map((note, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-navy/10 bg-frost/75 p-2.5 text-navy"
              >
                {note}
              </li>
            ))}
          </ul>
          {relatedCheckIns.map((chk) => (
            <div
              key={chk.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-navy/15 bg-powder-soft/45 p-3"
            >
              <div>
                <strong className="text-navy">
                  {chk.driverName} · {chk.reportedShipmentStatus}
                </strong>
                <div className="text-navy-muted">{chk.reportedIssue}</div>
              </div>
              <Link
                to={`/app/conversations/${chk.conversationId}`}
                className="inline-flex items-center gap-1 font-semibold text-powder-deep hover:underline"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                Transcript
              </Link>
            </div>
          ))}
        </section>

        <section className="fv-card space-y-3 p-5 text-xs">
          <h2 className="font-display text-lg font-semibold text-navy">Related Incidents</h2>
          {relatedIncidents.length === 0 ? (
            <p className="text-navy-muted">No incidents linked to this trip.</p>
          ) : (
            relatedIncidents.map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl border border-coral-deep/25 bg-coral-soft/35 p-3"
              >
                <div className="flex justify-between font-semibold text-navy">
                  <span>
                    {inc.id} · {inc.category}
                  </span>
                  <StatusBadge tone="coral">{inc.status}</StatusBadge>
                </div>
                <p className="mt-1 text-navy-muted">{inc.summary}</p>
              </div>
            ))
          )}
        </section>
      </div>
    </PageContainer>
  );
}
