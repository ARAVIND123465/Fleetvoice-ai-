import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { TripForm } from '@/components/trips/TripForm';

export default function EditTripPage(): JSX.Element {
  const { tripId } = useParams<{ tripId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const trips = useTripsStore((s) => s.trips);
  const updateTrip = useTripsStore((s) => s.updateTrip);
  const vehicles = useFleetStore((s) => s.vehicles);
  const vehicleDocs = useFleetStore((s) => s.documents);
  const drivers = useDriversStore((s) => s.drivers);
  const driverDocs = useDriversStore((s) => s.documents);
  const shipments = useShipmentsStore((s) => s.shipments);

  const trip = trips.find((t) => t.id === tripId && t.workspaceId === activeWorkspace.id);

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
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`Edit Trip · ${trip.id}`}
        title={`Edit ${trip.tripName}`}
        description="Update simulated shipment manifest, stops, or assigned vehicle/driver with full conflict checks."
        badgeLabel="Simulated Edit"
        badgeTone="powder"
        actions={
          <Link
            to={`/app/trips/${trip.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Trip
          </Link>
        }
      />

      <TripForm
        mode="edit"
        initialTrip={trip}
        vehicles={wsVehicles}
        drivers={wsDrivers}
        shipments={wsShipments}
        existingTrips={wsTrips}
        vehicleDocuments={vehicleDocs}
        driverDocuments={driverDocs}
        onSubmitTrip={(values) => updateTrip(trip.id, values, actorName)}
      />
    </PageContainer>
  );
}
