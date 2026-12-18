import { useMemo } from 'react';
import { AlertTriangle, PhoneCall } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { MOCK_CONTROL_TOWER_SHIPMENTS } from '@/data/shipments.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useAssignmentsStore } from '@/stores/assignments.store';
import { useConversationsStore } from '@/stores/conversations.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { calculateDocumentStatus } from '@/services/mockFleet.service';
import { AssignmentHistory } from '@/components/fleet/assignments/AssignmentHistory';
import { DocumentManagementTable } from '@/components/fleet/documents/DocumentManagementTable';
import { MaintenanceTable } from '@/components/fleet/maintenance/MaintenanceTable';
import { ActivityTimeline } from '@/components/fleet/overview/ActivityTimeline';
import { VehicleDetailHeader } from '@/components/fleet/vehicles/VehicleDetailHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const TABS = [
  'overview',
  'specifications',
  'assignment',
  'shipments',
  'maintenance',
  'documents',
  'conversations',
  'incidents',
  'activity',
] as const;

export default function VehicleDetailPage(): JSX.Element {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const initialTab = TABS.includes((requestedTab ?? '') as (typeof TABS)[number])
    ? (requestedTab as (typeof TABS)[number])
    : 'overview';

  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const vehicle = useFleetStore((s) =>
    s.vehicles.find((v) => v.id === vehicleId && v.workspaceId === activeWorkspace.id),
  );
  const allDocs = useFleetStore((s) => s.documents);
  const allMaintenance = useFleetStore((s) => s.maintenance);
  const allActivity = useFleetStore((s) => s.activity);
  const reminderDays = useFleetStore((s) => s.reminderDaysPreference);
  const setReminderDays = useFleetStore((s) => s.setReminderDaysPreference);
  const updateVehicleDoc = useFleetStore((s) => s.updateVehicleDocumentMetadata);
  const updateMaintStatus = useFleetStore((s) => s.updateMaintenanceRecord);
  const completeMaint = useFleetStore((s) => s.completeMaintenanceWithReview);
  const approveRoadworthy = useFleetStore((s) => s.approveVehicleRoadworthy);

  const drivers = useDriversStore((s) => s.drivers);
  const assignments = useAssignmentsStore((s) => s.assignments);
  const endAssignment = useAssignmentsStore((s) => s.endAssignment);
  const calls = useConversationsStore((s) => s.calls);

  const assignedDriver = useMemo(
    () => drivers.find((d) => d.id === vehicle?.assignedDriverId),
    [drivers, vehicle?.assignedDriverId],
  );

  const vehicleDocs = useMemo(
    () => allDocs.filter((d) => d.vehicleId === vehicle?.id),
    [allDocs, vehicle?.id],
  );

  const expiringDocs = useMemo(
    () =>
      vehicleDocs.filter((d) => {
        const st = calculateDocumentStatus(d.expiryDate);
        return st === 'Expired' || st === 'Expiring soon';
      }),
    [vehicleDocs],
  );

  const vehicleMaint = useMemo(
    () => allMaintenance.filter((m) => m.vehicleId === vehicle?.id),
    [allMaintenance, vehicle?.id],
  );

  const vehicleAssignments = useMemo(
    () => assignments.filter((a) => a.vehicleId === vehicle?.id),
    [assignments, vehicle?.id],
  );

  const vehicleShipments = useMemo(
    () =>
      MOCK_CONTROL_TOWER_SHIPMENTS.filter(
        (s) =>
          s.workspaceId === activeWorkspace.id && s.assignedVehicle === vehicle?.registrationNumber,
      ),
    [activeWorkspace.id, vehicle?.registrationNumber],
  );

  const vehicleConversations = useMemo(
    () =>
      calls.filter(
        (c) =>
          c.workspaceId === activeWorkspace.id &&
          c.relatedVehicleReg === vehicle?.registrationNumber,
      ),
    [calls, activeWorkspace.id, vehicle?.registrationNumber],
  );

  const vehicleIncidents = useMemo(
    () =>
      MOCK_CONTROL_TOWER_INCIDENTS.filter(
        (inc) =>
          inc.workspaceId === activeWorkspace.id && inc.vehicleRef === vehicle?.registrationNumber,
      ),
    [activeWorkspace.id, vehicle?.registrationNumber],
  );

  const vehicleActivity = useMemo(
    () => allActivity.filter((e) => e.entityId === vehicle?.id),
    [allActivity, vehicle?.id],
  );

  if (!vehicle) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated vehicle not found"
          description="The requested vehicle ID does not exist in the active workspace."
          action={
            <Link to="/app/fleet" className="btn-primary text-xs">
              Back to Fleet Directory
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <VehicleDetailHeader vehicle={vehicle} assignedDriverName={assignedDriver?.fullName} />

      {expiringDocs.length > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-coral-deep/30 bg-coral-soft/55 px-4 py-3 text-xs text-coral-ink"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {expiringDocs.length} document metadata item(s) expired or expiring within 30 days:{' '}
              {expiringDocs.map((d) => d.documentType).join(', ')}.
            </span>
          </div>
          <Link to="/app/fleet/documents" className="font-bold underline">
            Review Documents
          </Link>
        </div>
      ) : null}

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList className="flex w-full flex-wrap justify-start gap-1 rounded-2xl bg-surface p-1.5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="specifications">Specifications</TabsTrigger>
          <TabsTrigger value="assignment">Driver Assignment</TabsTrigger>
          <TabsTrigger value="shipments">Shipment History ({vehicleShipments.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance ({vehicleMaint.length})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({vehicleDocs.length})</TabsTrigger>
          <TabsTrigger value="conversations">
            Voice Conversations ({vehicleConversations.length})
          </TabsTrigger>
          <TabsTrigger value="incidents">Incidents ({vehicleIncidents.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity History ({vehicleActivity.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="fv-card space-y-3 p-5 text-xs">
            <h2 className="font-display text-lg font-semibold text-navy">Operational Summary</h2>
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-navy-muted">Current Location</dt>
                <dd className="font-semibold text-navy">{vehicle.currentLocation}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Availability</dt>
                <dd className="font-semibold text-navy">{vehicle.status}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Current Shipment</dt>
                <dd className="font-mono font-semibold text-navy">
                  {vehicle.currentShipmentId ? (
                    <Link
                      to={`/app/shipments/${vehicle.currentShipmentId}`}
                      className="text-powder-deep hover:underline"
                    >
                      {vehicle.currentShipmentId}
                    </Link>
                  ) : (
                    'None assigned'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Odometer &amp; Service</dt>
                <dd className="font-semibold text-navy">
                  {vehicle.odometerKm.toLocaleString()} km · Next {vehicle.nextServiceDate}
                </dd>
              </div>
            </dl>
            {vehicle.notes ? (
              <p className="rounded-xl border border-navy/10 bg-frost/70 p-3 text-navy-muted">
                {vehicle.notes}
              </p>
            ) : null}
          </div>

          <div className="fv-card p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-navy">Recent Activity</h2>
            <ActivityTimeline events={vehicleActivity.slice(0, 4)} />
          </div>
        </TabsContent>

        <TabsContent value="specifications">
          <div className="fv-card p-5 text-xs">
            <h2 className="mb-4 font-display text-lg font-semibold text-navy">
              Unit Specifications (Simulated Metadata)
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-navy-muted">Manufacturer &amp; Model</dt>
                <dd className="font-semibold text-navy">
                  {vehicle.manufacturer} {vehicle.model}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Manufacturing Year</dt>
                <dd className="font-semibold text-navy">{vehicle.manufacturingYear}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Fuel &amp; Ownership</dt>
                <dd className="font-semibold text-navy">
                  {vehicle.fuelType} · {vehicle.ownershipType}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Load Capacity</dt>
                <dd className="font-semibold text-navy">
                  {vehicle.loadCapacity} {vehicle.capacityUnit}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Required Driver License Class</dt>
                <dd className="font-semibold text-navy">{vehicle.requiredLicenseCategory}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Home Depot &amp; Region</dt>
                <dd className="font-semibold text-navy">
                  {vehicle.homeDepot} ({vehicle.region})
                </dd>
              </div>
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="assignment" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-navy">
              Driver Assignment History
            </h2>
            <Link
              to={`/app/fleet/assignments?vehicleId=${vehicle.id}`}
              className="btn-primary text-xs"
            >
              Assign or Reassign Driver
            </Link>
          </div>
          <AssignmentHistory
            assignments={vehicleAssignments}
            onEndAssignment={(id) => endAssignment(id, actorName)}
          />
        </TabsContent>

        <TabsContent value="shipments">
          {vehicleShipments.length === 0 ? (
            <EmptyState
              title="No simulated shipments linked"
              description="Assign this vehicle to a shipment in Shipment Management to view history here."
            />
          ) : (
            <div className="fv-card overflow-hidden">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
                    <th className="px-4 py-3">Shipment</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Corridor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {vehicleShipments.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-mono font-bold text-navy">
                        <Link to={`/app/shipments/${s.id}`} className="hover:underline">
                          {s.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-semibold text-navy">{s.customer}</td>
                      <td className="px-4 py-3 text-navy-muted">
                        {s.origin} → {s.destination}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={s.status === 'Delayed' ? 'coral' : 'powder'}>
                          {s.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-navy">{s.expectedDelivery}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-navy">
              Simulated Service &amp; Roadworthy Log
            </h2>
            <Link
              to={`/app/fleet/maintenance?vehicleId=${vehicle.id}`}
              className="btn-primary text-xs"
            >
              Schedule Maintenance
            </Link>
          </div>
          <MaintenanceTable
            records={vehicleMaint}
            onUpdateStatus={(id, status) => updateMaintStatus(id, { status }, actorName)}
            onCompleteMaintenance={(id) => completeMaint({ recordId: id, actor: actorName })}
            onApproveRoadworthy={(id) => approveRoadworthy(id, actorName)}
          />
        </TabsContent>

        <TabsContent value="documents">
          <DocumentManagementTable
            documents={vehicleDocs}
            reminderDaysPreference={reminderDays}
            onReminderDaysChange={setReminderDays}
            onUpdateDocument={(id, updates) => updateVehicleDoc(id, updates, actorName)}
          />
        </TabsContent>

        <TabsContent value="conversations">
          {vehicleConversations.length === 0 ? (
            <EmptyState
              title="No voice conversations recorded for this vehicle"
              description="Simulated inbound or outbound calls involving this registration number appear here."
            />
          ) : (
            <div className="space-y-3">
              {vehicleConversations.map((call) => (
                <div
                  key={call.id}
                  className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-powder-soft text-navy">
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="text-sm text-navy">
                        {call.id} · {call.callerName} ({call.language})
                      </strong>
                      <p className="text-navy-muted">
                        {call.purpose} · {call.summary.mainIssue}
                      </p>
                    </div>
                  </div>
                  <Link to={`/app/conversations/${call.id}`} className="btn-primary text-xs">
                    View Conversation Transcript
                  </Link>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="incidents">
          {vehicleIncidents.length === 0 ? (
            <EmptyState
              title="No open or historical incidents"
              description="No simulated incidents reference this vehicle in the workspace."
            />
          ) : (
            <div className="space-y-3">
              {vehicleIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="fv-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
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

        <TabsContent value="activity">
          <div className="fv-card p-5">
            <ActivityTimeline events={vehicleActivity} />
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
