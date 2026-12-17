import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { TripForm } from '@/components/trips/TripForm';

export default function CreateTripPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const vehicles = useFleetStore((s) => s.vehicles);
  const vehicleDocs = useFleetStore((s) => s.documents);
  const drivers = useDriversStore((s) => s.drivers);
  const driverDocs = useDriversStore((s) => s.documents);
  const shipments = useShipmentsStore((s) => s.shipments);
  const trips = useTripsStore((s) => s.trips);
  const createTrip = useTripsStore((s) => s.createTrip);

  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [vehicles, activeWorkspace.id],
  );
  const wsDrivers = useMemo(
    () => drivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [drivers, activeWorkspace.id],
  );
  const wsShipments = useMemo(
    () => shipments.filter((s) => s.workspaceId === activeWorkspace.id),
    [shipments, activeWorkspace.id],
  );
  const wsTrips = useMemo(
    () => trips.filter((t) => t.workspaceId === activeWorkspace.id),
    [trips, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Trip Dispatch`}
        title="Create Simulated Trip"
        description="Configure illustrative trip corridor stops, cargo manifest, and validated vehicle/driver assignment."
        badgeLabel="Simulated Trip"
        badgeTone="powder"
        actions={
          <Link
            to="/app/trips"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Trips
          </Link>
        }
      />

      <TripForm
        mode="create"
        vehicles={wsVehicles}
        drivers={wsDrivers}
        shipments={wsShipments}
        existingTrips={wsTrips}
        vehicleDocuments={vehicleDocs}
        driverDocuments={driverDocs}
        onSubmitTrip={(values) => createTrip(activeWorkspace.id, values, actorName)}
      />
    </PageContainer>
  );
}
