import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { VehicleForm } from '@/components/fleet/vehicles/VehicleForm';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function CreateVehiclePage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const vehicles = useFleetStore((s) => s.vehicles);
  const addVehicle = useFleetStore((s) => s.addVehicle);

  const existingRegistrations = vehicles.filter((v) => v.workspaceId === activeWorkspace.id);

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Fleet Registry`}
        title="Add Simulated Vehicle"
        description="Register a new simulated vehicle with specifications and document expiry dates. Does not connect to government Vahan or GPS telematics."
        badgeLabel="Simulated Creation"
        badgeTone="powder"
        actions={
          <Link
            to="/app/fleet"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Fleet
          </Link>
        }
      />

      <VehicleForm
        mode="create"
        existingRegistrations={existingRegistrations}
        onSubmitValues={(values) => {
          const created = addVehicle(activeWorkspace.id, values, actorName);
          navigate(`/app/fleet/${created.id}`);
        }}
      />
    </PageContainer>
  );
}
