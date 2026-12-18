import { useMemo } from 'react';
import { PhoneCall } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useAssignmentsStore } from '@/stores/assignments.store';
import { useConversationsStore } from '@/stores/conversations.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { ActivityTimeline } from '@/components/fleet/overview/ActivityTimeline';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ShipmentDetailHeader } from '@/components/shipments/creation/ShipmentDetailHeader';
import { ShipmentProgressIndicator } from '@/components/shipments/creation/ShipmentProgressIndicator';
import { ProofOfDeliveryPreview } from '@/components/shipments/delivery/ProofOfDeliveryPreview';
import { DispatchAssignmentDialog } from '@/components/shipments/dispatch/DispatchAssignmentDialog';
import { ETAUpdateForm } from '@/components/shipments/dispatch/ETAUpdateForm';
import { ShipmentTimeline } from '@/components/shipments/timeline/ShipmentTimeline';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const DETAIL_TABS = [
  'overview',
  'timeline',
  'trip',
  'vehicle',
  'cargo',
  'conversations',
  'incidents',
  'documents',
  'delivery',
  'activity',
] as const;

export default function ShipmentDetailPage(): JSX.Element {
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');

  const defaultTab = location.pathname.endsWith('/timeline')
    ? 'timeline'
    : DETAIL_TABS.includes((tabParam ?? '') as (typeof DETAIL_TABS)[number])
      ? (tabParam as (typeof DETAIL_TABS)[number])
      : 'overview';

  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const shipment = useShipmentsStore((s) =>
    s.shipments.find((item) => item.id === shipmentId && item.workspaceId === activeWorkspace.id),
  );
  const allEvents = useShipmentsStore((s) => s.events);
  const allDeliveries = useShipmentsStore((s) => s.deliveries);
  const transitionShipmentStatus = useShipmentsStore((s) => s.transitionShipmentStatus);
  const updateShipmentEta = useShipmentsStore((s) => s.updateShipmentEta);
  const assignVehicleDriverToShipment = useShipmentsStore((s) => s.assignVehicleDriverToShipment);

  const vehicles = useFleetStore((s) => s.vehicles);
  const vehicleDocs = useFleetStore((s) => s.documents);
  const fleetActivity = useFleetStore((s) => s.activity);
  const drivers = useDriversStore((s) => s.drivers);
  const driverDocs = useDriversStore((s) => s.documents);
  const assignments = useAssignmentsStore((s) => s.assignments);
  const trips = useTripsStore((s) => s.trips);
  const calls = useConversationsStore((s) => s.calls);

  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [vehicles, activeWorkspace.id],
  );
  const wsDrivers = useMemo(
    () => drivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [drivers, activeWorkspace.id],
  );
  const wsTrips = useMemo(
    () => trips.filter((t) => t.workspaceId === activeWorkspace.id),
    [trips, activeWorkspace.id],
  );

  const shipmentEvents = useMemo(
    () => allEvents.filter((e) => e.shipmentId === shipment?.id),
    [allEvents, shipment?.id],
  );

  const relatedTrip = useMemo(
    () => wsTrips.find((t) => t.id === shipment?.tripId),
    [wsTrips, shipment?.tripId],
  );

  const relatedConversations = useMemo(
    () =>
      calls.filter(
        (c) =>
          c.workspaceId === activeWorkspace.id &&
          (c.relatedShipmentId === shipment?.id || shipment?.relatedConversationIds.includes(c.id)),
      ),
    [calls, activeWorkspace.id, shipment],
  );

  const relatedIncidents = useMemo(
    () =>
      MOCK_CONTROL_TOWER_INCIDENTS.filter(
        (inc) =>
          inc.workspaceId === activeWorkspace.id &&
          (inc.shipmentRef === shipment?.id || shipment?.relatedIncidentIds.includes(inc.id)),
      ),
    [activeWorkspace.id, shipment],
  );

  const relatedDeliveries = useMemo(
    () => allDeliveries.filter((d) => d.shipmentId === shipment?.id),
    [allDeliveries, shipment?.id],
  );

  if (!shipment) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated shipment not found"
          description="The requested shipment ID was not found in the active workspace."
          action={
            <Link to="/app/shipments" className="btn-primary text-xs">
              Back to Shipments
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <ShipmentDetailHeader shipment={shipment} />
      <ShipmentProgressIndicator status={shipment.status} />

      <Tabs defaultValue={defaultTab} className="space-y-4">
        <TabsList className="flex w-full flex-wrap justify-start gap-1 rounded-2xl bg-surface p-1.5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Shipment Timeline ({shipmentEvents.length})</TabsTrigger>
          <TabsTrigger value="trip">Trip Details</TabsTrigger>
          <TabsTrigger value="vehicle">Vehicle &amp; Driver</TabsTrigger>
          <TabsTrigger value="cargo">Cargo Info</TabsTrigger>
          <TabsTrigger value="conversations">
            Voice Conversations ({relatedConversations.length})
          </TabsTrigger>
          <TabsTrigger value="incidents">Incidents ({relatedIncidents.length})</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="delivery">Delivery Confirmation</TabsTrigger>
          <TabsTrigger value="activity">Activity History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="fv-card space-y-3 p-5 text-xs">
              <h2 className="font-display text-lg font-semibold text-navy">Operational Overview</h2>
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-navy-muted">Original Delivery ETA</dt>
                  <dd className="font-mono font-semibold text-navy">
                    {shipment.eta.originalPlannedEta}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-muted">Current Estimated ETA</dt>
                  <dd className="font-mono font-semibold text-navy">
                    {shipment.eta.currentEstimatedEta}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-muted">Related Trip</dt>
                  <dd className="font-mono font-semibold text-navy">
                    {relatedTrip ? (
                      <Link
                        to={`/app/trips/${relatedTrip.id}`}
                        className="text-powder-deep hover:underline"
                      >
                        {relatedTrip.id} · {relatedTrip.status}
                      </Link>
                    ) : (
                      'Unassigned'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-navy-muted">Pending Approvals</dt>
                  <dd className="font-semibold text-navy">{shipment.pendingApprovalCount}</dd>
                </div>
              </dl>
              {shipment.eta.proposedRecoveryAction ? (
                <div className="rounded-xl border border-coral-deep/25 bg-coral-soft/45 p-3 font-medium text-coral-ink">
                  <strong>Proposed Action:</strong> {shipment.eta.proposedRecoveryAction}
                </div>
              ) : null}
            </div>

            <ETAUpdateForm
              eta={shipment.eta}
              onUpdateEta={(vals) => updateShipmentEta(shipment.id, vals, actorName)}
            />
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <ShipmentTimeline
            currentStatus={shipment.status}
            events={shipmentEvents}
            onTransitionStatus={(nextStatus, note) =>
              transitionShipmentStatus({
                shipmentId: shipment.id,
                nextStatus,
                actor: actorName,
                note,
              })
            }
          />
        </TabsContent>

        <TabsContent value="trip">
          {relatedTrip ? (
            <div className="fv-card space-y-3 p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-navy">
                  {relatedTrip.id} · {relatedTrip.tripName}
                </h2>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/app/tracking/playback/${relatedTrip.id}`}
                    className="rounded-xl border border-navy/15 bg-frost px-3 py-1.5 text-xs font-semibold text-navy hover:bg-powder-soft"
                  >
                    Track &amp; Replay
                  </Link>
                  <Link to={`/app/trips/${relatedTrip.id}`} className="btn-primary text-xs">
                    Manage Trip Stops
                  </Link>
                </div>
              </div>
              <p className="text-navy-muted">
                {relatedTrip.origin} → {relatedTrip.destination} ({relatedTrip.estimatedDistanceKm}{' '}
                km illustrative) · Progress {relatedTrip.progressPct}%
              </p>
            </div>
          ) : (
            <EmptyState
              title="No trip assigned to this shipment"
              description="Assign this shipment to an existing or new trip under Vehicle & Driver."
              action={
                <Link to="/app/trips/create" className="btn-primary text-xs">
                  Create Simulated Trip
                </Link>
              }
            />
          )}
        </TabsContent>

        <TabsContent value="vehicle">
          <DispatchAssignmentDialog
            shipment={shipment}
            vehicles={wsVehicles}
            drivers={wsDrivers}
            trips={wsTrips}
            assignments={assignments}
            vehicleDocuments={vehicleDocs}
            driverDocuments={driverDocs}
            onAssign={(params) =>
              assignVehicleDriverToShipment({
                shipmentId: shipment.id,
                vehicleId: params.vehicleId,
                driverId: params.driverId,
                tripId: params.tripId,
                actor: actorName,
              })
            }
          />
        </TabsContent>

        <TabsContent value="cargo">
          <div className="fv-card p-5 text-xs">
            <h2 className="mb-4 font-display text-lg font-semibold text-navy">
              Cargo Specifications
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-navy-muted">Cargo Description</dt>
                <dd className="font-semibold text-navy">{shipment.cargo.description}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Packages &amp; Weight</dt>
                <dd className="font-semibold text-navy">
                  {shipment.cargo.packageCount} pkgs · {shipment.cargo.weightValue}{' '}
                  {shipment.cargo.weightUnit}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Volume</dt>
                <dd className="font-semibold text-navy">{shipment.cargo.volumeCbm} CBM</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Special Handling</dt>
                <dd className="font-semibold text-navy">
                  {shipment.cargo.specialHandling ?? 'Standard freight'}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Temperature Control</dt>
                <dd className="font-semibold text-navy">
                  {shipment.cargo.temperatureRequirement ?? 'Ambient'}
                </dd>
              </div>
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="conversations">
          {relatedConversations.length === 0 ? (
            <EmptyState
              title="No voice conversations recorded for this shipment"
              description="Simulated calls touching this shipment ID appear here."
            />
          ) : (
            <div className="space-y-3">
              {relatedConversations.map((c) => (
                <div
                  key={c.id}
                  className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-powder-soft text-navy">
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="text-sm text-navy">
                        {c.id} · {c.callerName} ({c.language})
                      </strong>
                      <p className="text-navy-muted">{c.summary.mainIssue}</p>
                    </div>
                  </div>
                  <Link to={`/app/conversations/${c.id}`} className="btn-primary text-xs">
                    Inspect Transcript
                  </Link>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="incidents">
          {relatedIncidents.length === 0 ? (
            <EmptyState
              title="No linked operational incidents"
              description="Breakdown or delay incidents linked to this shipment appear here."
            />
          ) : (
            <div className="space-y-3">
              {relatedIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="fv-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/app/incidents/${inc.id}`}
                        className="text-sm font-bold text-navy hover:underline"
                      >
                        {inc.id} · {inc.category}
                      </Link>
                      <StatusBadge tone={inc.severity === 'Critical' ? 'coral' : 'powder'}>
                        {inc.severity} · {inc.status}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-navy-muted">{inc.summary}</p>
                  </div>
                  <Link to={`/app/incidents/${inc.id}`} className="btn-primary text-xs">
                    Open Incident
                  </Link>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="documents">
          <div className="fv-card p-5 text-xs">
            <h2 className="font-display text-lg font-semibold text-navy">
              Simulated Document References
            </h2>
            <p className="mt-1 text-navy-muted">
              Demonstration manifest label:{' '}
              <strong className="font-mono text-navy">
                manifest-{shipment.id.toLowerCase()}-demo.pdf
              </strong>{' '}
              (No real document file storage enabled.)
            </p>
          </div>
        </TabsContent>

        <TabsContent value="delivery" className="space-y-4">
          <div className="flex justify-between">
            <h2 className="font-display text-lg font-semibold text-navy">
              Delivery Confirmation &amp; Proof of Delivery
            </h2>
            <Link to={`/app/shipments/${shipment.id}/delivery`} className="btn-primary text-xs">
              Open Delivery Confirmation Workflow
            </Link>
          </div>
          {relatedDeliveries.length > 0 ? (
            relatedDeliveries.map((del) => (
              <ProofOfDeliveryPreview key={del.id} confirmation={del} />
            ))
          ) : (
            <EmptyState
              title="Pending delivery confirmation"
              description="Record a simulated proof of delivery when cargo arrives at destination."
            />
          )}
        </TabsContent>

        <TabsContent value="activity">
          <div className="fv-card p-5">
            <ActivityTimeline
              events={fleetActivity.filter((e) => e.description.includes(shipment.id))}
              emptyTitle="See Shipment Timeline tab for full order history"
            />
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
