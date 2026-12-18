import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { IncidentCreationForm } from '@/components/incidents/management/IncidentCreationForm';

export default function EditIncidentPage(): JSX.Element {
  const { incidentId } = useParams<{ incidentId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allIncidents = useIncidentsStore((s) => s.incidents);
  const updateIncident = useIncidentsStore((s) => s.updateIncident);
  const shipments = useShipmentsStore((s) => s.shipments);
  const trips = useTripsStore((s) => s.trips);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);
  const warehouses = useCustomersStore((s) => s.warehouses);

  const incident = useMemo(
    () => allIncidents.find((i) => i.id === incidentId && i.workspaceId === activeWorkspace.id),
    [allIncidents, incidentId, activeWorkspace.id],
  );

  const wsShipments = useMemo(
    () => shipments.filter((s) => s.workspaceId === activeWorkspace.id),
    [shipments, activeWorkspace.id],
  );
  const wsTrips = useMemo(
    () => trips.filter((t) => t.workspaceId === activeWorkspace.id),
    [trips, activeWorkspace.id],
  );
  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [vehicles, activeWorkspace.id],
  );
  const wsDrivers = useMemo(
    () => drivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [drivers, activeWorkspace.id],
  );
  const wsWarehouses = useMemo(
    () => warehouses.filter((w) => w.workspaceId === activeWorkspace.id),
    [warehouses, activeWorkspace.id],
  );

  if (!incident) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated incident not found"
          description="The requested incident does not exist in this workspace."
          action={
            <Link to="/app/incidents" className="btn-primary text-xs">
              Back to Incidents
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`${incident.id} · Edit Incident`}
        title={`Edit ${incident.id}`}
        description="Update simulated incident severity, classification, linked fleet entities, and supporting notes."
        badgeLabel="Simulation Record"
        badgeTone="powder"
        actions={
          <Link
            to={`/app/incidents/${incident.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Detail
          </Link>
        }
      />

      <IncidentCreationForm
        mode="edit"
        workspaceId={activeWorkspace.id}
        existingIncidentId={incident.id}
        initialValues={{
          title: incident.title,
          category: incident.category,
          severity: incident.severity,
          region: incident.region,
          description: incident.description,
          reportedLocation: incident.reportedLocation,
          reportedTimestamp: incident.reportedTimestamp,
          shipmentId: incident.shipmentId ?? '',
          tripId: incident.tripId ?? '',
          vehicleId: incident.vehicleId ?? '',
          driverId: incident.driverId ?? '',
          warehouseId: incident.warehouseId ?? '',
          source: incident.source,
          assignedOperator: incident.assignedOperator,
          operationalImpact: incident.operationalImpact,
          supportingNotes: incident.supportingNotes,
        }}
        allWorkspaceIncidents={allIncidents}
        shipments={wsShipments}
        trips={wsTrips}
        vehicles={wsVehicles}
        drivers={wsDrivers}
        warehouses={wsWarehouses}
        onSubmitIncident={(values) => {
          const matchedVeh = wsVehicles.find((v) => v.id === values.vehicleId);
          const matchedDrv = wsDrivers.find((d) => d.id === values.driverId);
          updateIncident(incident.id, values, actorName, {
            vehicleReg: matchedVeh?.registrationNumber ?? null,
            driverName: matchedDrv?.fullName ?? null,
          });
          navigate(`/app/incidents/${incident.id}`);
        }}
      />
    </PageContainer>
  );
}
