import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useAssignmentsStore } from '@/stores/assignments.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { AssignmentForm } from '@/components/fleet/assignments/AssignmentForm';
import { AssignmentHistory } from '@/components/fleet/assignments/AssignmentHistory';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function AssignmentsPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const defaultVehicleId = searchParams.get('vehicleId') ?? undefined;
  const defaultDriverId = searchParams.get('driverId') ?? undefined;

  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const vehicles = useFleetStore((s) => s.vehicles);
  const vehicleDocs = useFleetStore((s) => s.documents);
  const drivers = useDriversStore((s) => s.drivers);
  const driverDocs = useDriversStore((s) => s.documents);
  const assignments = useAssignmentsStore((s) => s.assignments);
  const createAssignment = useAssignmentsStore((s) => s.createAssignment);
  const endAssignment = useAssignmentsStore((s) => s.endAssignment);

  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [vehicles, activeWorkspace.id],
  );
  const wsDrivers = useMemo(
    () => drivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [drivers, activeWorkspace.id],
  );
  const wsAssignments = useMemo(
    () => assignments.filter((a) => a.workspaceId === activeWorkspace.id),
    [assignments, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Dispatch Readiness`}
        title="Vehicle and Driver Assignments"
        description="Pair available vehicles and eligible drivers cleanly with license class, document expiry, and double-booking conflict protection. Does not initiate live dispatch."
        badgeLabel="Simulated Assignments"
        badgeTone="powder"
        actions={
          <Link
            to="/app/fleet"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Fleet Directory
          </Link>
        }
      />

      <AssignmentForm
        vehicles={wsVehicles}
        drivers={wsDrivers}
        assignments={wsAssignments}
        vehicleDocuments={vehicleDocs}
        driverDocuments={driverDocs}
        defaultVehicleId={defaultVehicleId}
        defaultDriverId={defaultDriverId}
        onAssign={(values, confirmReplaceConflict) =>
          createAssignment({
            workspaceId: activeWorkspace.id,
            vehicleId: values.vehicleId,
            driverId: values.driverId,
            startDate: values.startDate,
            expectedEndDate: values.expectedEndDate,
            region: values.region,
            notes: values.notes,
            actor: actorName,
            confirmReplaceConflict,
          })
        }
      />

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-navy">Assignment History</h2>
        <AssignmentHistory
          assignments={wsAssignments}
          onEndAssignment={(id) => endAssignment(id, actorName)}
        />
      </div>
    </PageContainer>
  );
}
