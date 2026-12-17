import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { VehicleForm } from '@/components/fleet/vehicles/VehicleForm';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function EditVehiclePage(): JSX.Element {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const vehicles = useFleetStore((s) => s.vehicles);
  const updateVehicle = useFleetStore((s) => s.updateVehicle);

  const vehicle = vehicles.find((v) => v.id === vehicleId && v.workspaceId === activeWorkspace.id);

  if (!vehicle) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated vehicle not found"
          description="The requested vehicle ID was not found in the active workspace."
          action={
            <Link to="/app/fleet" className="btn-primary text-xs">
              Return to Fleet
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`Edit Vehicle · ${vehicle.registrationNumber}`}
        title={`Edit ${vehicle.displayName}`}
        description="Update simulated specifications, depot home base, or document expiry dates."
        badgeLabel="Simulated Edit"
        badgeTone="powder"
        actions={
          <Link
            to={`/app/fleet/${vehicle.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel &amp; View Profile
          </Link>
        }
      />

      <VehicleForm
        mode="edit"
        initialVehicle={vehicle}
        existingRegistrations={vehicles.filter((v) => v.workspaceId === activeWorkspace.id)}
        onSubmitValues={(values) => {
          updateVehicle(vehicle.id, values, actorName);
          navigate(`/app/fleet/${vehicle.id}`);
        }}
      />
    </PageContainer>
  );
}
