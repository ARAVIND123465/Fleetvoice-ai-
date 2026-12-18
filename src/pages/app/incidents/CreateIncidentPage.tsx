import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { IncidentCreationForm } from '@/components/incidents/management/IncidentCreationForm';

export default function CreateIncidentPage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allIncidents = useIncidentsStore((s) => s.incidents);
  const createIncident = useIncidentsStore((s) => s.createIncident);
  const shipments = useShipmentsStore((s) => s.shipments);
  const trips = useTripsStore((s) => s.trips);
  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);
  const warehouses = useCustomersStore((s) => s.warehouses);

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

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Exception Intake`}
        title="Report Operational Incident"
        description="Log a simulated operational breakdown, delay, dock waiting, or verification exception linked to workspace logistics entities."
        badgeLabel="Frontend Simulation"
        badgeTone="powder"
        actions={
          <Link
            to="/app/incidents"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Incidents
          </Link>
        }
      />

      <IncidentCreationForm
        mode="create"
        workspaceId={activeWorkspace.id}
        allWorkspaceIncidents={allIncidents}
        shipments={wsShipments}
        trips={wsTrips}
        vehicles={wsVehicles}
        drivers={wsDrivers}
        warehouses={wsWarehouses}
        onSubmitIncident={(values, asDraft) => {
          const matchedVeh = wsVehicles.find((v) => v.id === values.vehicleId);
          const matchedDrv = wsDrivers.find((d) => d.id === values.driverId);
          const res = createIncident(activeWorkspace.id, values, {
            isDraft: asDraft,
            actorName,
            vehicleReg: matchedVeh?.registrationNumber ?? null,
            driverName: matchedDrv?.fullName ?? null,
          });
          navigate(`/app/incidents/${res.incident.id}`);
        }}
      />
    </PageContainer>
  );
}
