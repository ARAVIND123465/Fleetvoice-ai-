import { useMemo } from 'react';
import { PhoneCall } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { MOCK_CONTROL_TOWER_SHIPMENTS } from '@/data/shipments.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useAssignmentsStore } from '@/stores/assignments.store';
import { useConversationsStore } from '@/stores/conversations.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { DriverCheckInTable } from '@/components/drivers/check-ins/DriverCheckInTable';
import { DriverDetailHeader } from '@/components/drivers/management/DriverDetailHeader';
import { AssignmentHistory } from '@/components/fleet/assignments/AssignmentHistory';
import { DocumentManagementTable } from '@/components/fleet/documents/DocumentManagementTable';
import { ActivityTimeline } from '@/components/fleet/overview/ActivityTimeline';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const DRIVER_TABS = [
  'overview',
  'assignment',
  'trips',
  'conversations',
  'check-ins',
  'documents',
  'incidents',
  'activity',
] as const;

export default function DriverDetailPage(): JSX.Element {
  const { driverId } = useParams<{ driverId: string }>();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const initialTab = DRIVER_TABS.includes((requested ?? '') as (typeof DRIVER_TABS)[number])
    ? (requested as (typeof DRIVER_TABS)[number])
    : 'overview';

  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const driver = useDriversStore((s) =>
    s.drivers.find((d) => d.id === driverId && d.workspaceId === activeWorkspace.id),
  );
  const allDocs = useDriversStore((s) => s.documents);
  const allCheckIns = useDriversStore((s) => s.checkIns);
  const reminderDays = useDriversStore((s) => s.reminderDaysPreference);
  const setReminderDays = useDriversStore((s) => s.setReminderDaysPreference);
  const updateDriverDoc = useDriversStore((s) => s.updateDriverDocumentMetadata);

  const vehicles = useFleetStore((s) => s.vehicles);
  const allActivity = useFleetStore((s) => s.activity);
  const assignments = useAssignmentsStore((s) => s.assignments);
  const endAssignment = useAssignmentsStore((s) => s.endAssignment);
  const calls = useConversationsStore((s) => s.calls);

  const assignedVehicle = useMemo(
    () => vehicles.find((v) => v.id === driver?.assignedVehicleId),
    [vehicles, driver?.assignedVehicleId],
  );

  const driverAssignments = useMemo(
    () => assignments.filter((a) => a.driverId === driver?.id),
    [assignments, driver?.id],
  );

  const driverShipments = useMemo(
    () =>
      MOCK_CONTROL_TOWER_SHIPMENTS.filter(
        (s) => s.workspaceId === activeWorkspace.id && s.driverName === driver?.fullName,
      ),
    [activeWorkspace.id, driver?.fullName],
  );

  const driverCheckIns = useMemo(
    () => allCheckIns.filter((c) => c.driverId === driver?.id),
    [allCheckIns, driver?.id],
  );

  const driverDocs = useMemo(
    () => allDocs.filter((d) => d.driverId === driver?.id),
    [allDocs, driver?.id],
  );

  const driverConversations = useMemo(() => {
    const checkInConvIds = new Set(driverCheckIns.map((c) => c.conversationId));
    return calls.filter(
      (call) =>
        call.workspaceId === activeWorkspace.id &&
        (checkInConvIds.has(call.id) ||
          call.callerName.toLowerCase().includes((driver?.fullName ?? '').toLowerCase()) ||
          (assignedVehicle && call.relatedVehicleReg === assignedVehicle.registrationNumber)),
    );
  }, [calls, activeWorkspace.id, driverCheckIns, driver?.fullName, assignedVehicle]);

  const driverIncidents = useMemo(() => {
    const incidentIds = new Set(driverCheckIns.map((c) => c.incidentId).filter(Boolean));
    return MOCK_CONTROL_TOWER_INCIDENTS.filter(
      (inc) =>
        inc.workspaceId === activeWorkspace.id &&
        (incidentIds.has(inc.id) ||
          (assignedVehicle && inc.vehicleRef === assignedVehicle.registrationNumber) ||
          inc.summary.toLowerCase().includes((driver?.fullName ?? '').toLowerCase())),
    );
  }, [activeWorkspace.id, driverCheckIns, assignedVehicle, driver?.fullName]);

  const driverActivity = useMemo(
    () => allActivity.filter((e) => e.entityId === driver?.id),
    [allActivity, driver?.id],
  );

  if (!driver) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated driver not found"
          description="The requested driver ID was not found in the active workspace."
          action={
            <Link to="/app/drivers" className="btn-primary text-xs">
              Back to Drivers
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <DriverDetailHeader driver={driver} vehicleReg={assignedVehicle?.registrationNumber} />

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList className="flex w-full flex-wrap justify-start gap-1 rounded-2xl bg-surface p-1.5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assignment">Vehicle Assignment</TabsTrigger>
          <TabsTrigger value="trips">Trip History ({driverShipments.length})</TabsTrigger>
          <TabsTrigger value="conversations">
            Voice Conversations ({driverConversations.length})
          </TabsTrigger>
          <TabsTrigger value="check-ins">Check-in History ({driverCheckIns.length})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({driverDocs.length})</TabsTrigger>
          <TabsTrigger value="incidents">Incidents ({driverIncidents.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity History ({driverActivity.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="fv-card space-y-3 p-5 text-xs">
            <h2 className="font-display text-lg font-semibold text-navy">
              Driver Operational Profile
            </h2>
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-navy-muted">Last Reported Location</dt>
                <dd className="font-semibold text-navy">{driver.lastReportedLocation}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Last Check-In</dt>
                <dd className="font-semibold text-navy">{driver.lastCheckInAt}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Demo Contact Placeholder</dt>
                <dd className="font-mono font-semibold text-navy">{driver.demoPhone}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">Spoken Languages</dt>
                <dd className="font-semibold text-navy">{driver.spokenLanguages.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-navy-muted">License Metadata</dt>
                <dd className="font-mono font-semibold text-navy">
                  {driver.demoLicenseNumber} · Exp {driver.licenseExpiry}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Current Shipment</dt>
                <dd className="font-mono font-semibold text-navy">
                  {driver.currentShipmentId ? (
                    <Link
                      to={`/app/shipments/${driver.currentShipmentId}`}
                      className="text-powder-deep hover:underline"
                    >
                      {driver.currentShipmentId}
                    </Link>
                  ) : (
                    'None assigned'
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="fv-card p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-navy">Recent Activity</h2>
            <ActivityTimeline events={driverActivity.slice(0, 4)} />
          </div>
        </TabsContent>

        <TabsContent value="assignment" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-navy">
              Assigned Vehicles History
            </h2>
            <Link
              to={`/app/fleet/assignments?driverId=${driver.id}`}
              className="btn-primary text-xs"
            >
              Assign or Reassign Vehicle
            </Link>
          </div>
          <AssignmentHistory
            assignments={driverAssignments}
            onEndAssignment={(id) => endAssignment(id, actorName)}
          />
        </TabsContent>

        <TabsContent value="trips">
          {driverShipments.length === 0 ? (
            <EmptyState
              title="No trips recorded for this driver"
              description="Simulated trip legs assigned to this driver appear here."
            />
          ) : (
            <div className="fv-card overflow-hidden">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
                    <th className="px-4 py-3">Shipment</th>
                    <th className="px-4 py-3">Corridor</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {driverShipments.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-mono font-bold text-navy">
                        <Link to={`/app/shipments/${s.id}`} className="hover:underline">
                          {s.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-navy-muted">
                        {s.origin} → {s.destination}
                      </td>
                      <td className="px-4 py-3 text-navy">{s.customer}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={s.status === 'Delayed' ? 'coral' : 'powder'}>
                          {s.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="conversations">
          {driverConversations.length === 0 ? (
            <EmptyState
              title="No voice conversations found"
              description="Simulated voice calls matching this driver or assigned vehicle appear here."
            />
          ) : (
            <div className="space-y-3">
              {driverConversations.map((call) => (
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
                        {call.id} · {call.purpose} ({call.language})
                      </strong>
                      <p className="text-navy-muted">{call.summary.mainIssue}</p>
                    </div>
                  </div>
                  <Link to={`/app/conversations/${call.id}`} className="btn-primary text-xs">
                    Open Conversation Detail
                  </Link>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="check-ins">
          <DriverCheckInTable checkIns={driverCheckIns} />
        </TabsContent>

        <TabsContent value="documents">
          <DocumentManagementTable
            documents={driverDocs}
            reminderDaysPreference={reminderDays}
            onReminderDaysChange={setReminderDays}
            onUpdateDocument={(id, updates) => updateDriverDoc(id, updates, actorName)}
          />
        </TabsContent>

        <TabsContent value="incidents">
          {driverIncidents.length === 0 ? (
            <EmptyState
              title="No linked incidents"
              description="Simulated incidents associated with this driver will appear here."
            />
          ) : (
            <div className="space-y-3">
              {driverIncidents.map((inc) => (
                <div key={inc.id} className="fv-card p-4 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong className="text-sm text-navy">
                      {inc.id} · {inc.category}
                    </strong>
                    <StatusBadge tone={inc.severity === 'Critical' ? 'coral' : 'powder'}>
                      {inc.severity} · {inc.status}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-navy-muted">{inc.summary}</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="activity">
          <div className="fv-card p-5">
            <ActivityTimeline events={driverActivity} />
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
