import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { MaintenanceStatus } from '@/types/maintenance.types';
import { MaintenanceForm } from '@/components/fleet/maintenance/MaintenanceForm';
import { MaintenanceTable } from '@/components/fleet/maintenance/MaintenanceTable';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

type FilterTab = 'All' | MaintenanceStatus | 'Breakdown';

export default function MaintenancePage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const defaultVehicleId = searchParams.get('vehicleId') ?? undefined;
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allVehicles = useFleetStore((s) => s.vehicles);
  const allMaint = useFleetStore((s) => s.maintenance);
  const addMaintenanceRecord = useFleetStore((s) => s.addMaintenanceRecord);
  const updateMaintenanceRecord = useFleetStore((s) => s.updateMaintenanceRecord);
  const completeMaintenanceWithReview = useFleetStore((s) => s.completeMaintenanceWithReview);
  const approveVehicleRoadworthy = useFleetStore((s) => s.approveVehicleRoadworthy);

  const [tab, setTab] = useState<FilterTab>('All');

  const workspaceVehicles = useMemo(
    () => allVehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [allVehicles, activeWorkspace.id],
  );

  const workspaceRecords = useMemo(
    () => allMaint.filter((m) => m.workspaceId === activeWorkspace.id),
    [allMaint, activeWorkspace.id],
  );

  const filteredRecords = useMemo(() => {
    if (tab === 'All') return workspaceRecords;
    if (tab === 'Breakdown')
      return workspaceRecords.filter((m) => m.category === 'Breakdown repair');
    return workspaceRecords.filter((m) => m.status === tab);
  }, [workspaceRecords, tab]);

  const counts = useMemo(
    () => ({
      upcoming: workspaceRecords.filter((m) => m.status === 'Scheduled').length,
      overdue: workspaceRecords.filter((m) => m.status === 'Overdue').length,
      inProgress: workspaceRecords.filter((m) => m.status === 'In progress').length,
      completed: workspaceRecords.filter((m) => m.status === 'Completed').length,
      breakdown: workspaceRecords.filter((m) => m.category === 'Breakdown repair').length,
    }),
    [workspaceRecords],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Workshop & Maintenance`}
        title="Vehicle Maintenance Management"
        description="Track upcoming, overdue, breakdown-related, and in-progress workshop work orders. Completing maintenance holds unit availability until explicit simulated operator roadworthy sign-off."
        badgeLabel="Simulated Service Log"
        badgeTone="coral"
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="fv-card p-3.5 text-xs">
          <div className="font-bold uppercase text-navy-muted">Upcoming</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {counts.upcoming}
          </div>
        </div>
        <div className="fv-card border-coral-deep/25 bg-coral-soft/20 p-3.5 text-xs">
          <div className="font-bold uppercase text-coral-ink">Overdue</div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-ink">
            {counts.overdue}
          </div>
        </div>
        <div className="fv-card p-3.5 text-xs">
          <div className="font-bold uppercase text-navy-muted">Under Maintenance</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {counts.inProgress}
          </div>
        </div>
        <div className="fv-card p-3.5 text-xs">
          <div className="font-bold uppercase text-navy-muted">Completed</div>
          <div className="mt-1 font-display text-2xl font-semibold text-success">
            {counts.completed}
          </div>
        </div>
        <div className="fv-card p-3.5 text-xs">
          <div className="font-bold uppercase text-navy-muted">Breakdown Repairs</div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
            {counts.breakdown}
          </div>
        </div>
      </div>

      <MaintenanceForm
        vehicles={workspaceVehicles}
        defaultVehicleId={defaultVehicleId}
        onSubmitMaintenance={(values) =>
          addMaintenanceRecord(activeWorkspace.id, values, actorName)
        }
      />

      <div className="flex flex-wrap gap-2">
        {(['All', 'Scheduled', 'Overdue', 'In progress', 'Completed', 'Breakdown'] as const).map(
          (item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === item
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {item === 'Breakdown' ? 'Breakdown Repairs' : item}
            </button>
          ),
        )}
      </div>

      <MaintenanceTable
        records={filteredRecords}
        onUpdateStatus={(id, status) => updateMaintenanceRecord(id, { status }, actorName)}
        onCompleteMaintenance={(id) =>
          completeMaintenanceWithReview({
            recordId: id,
            actor: actorName,
            markRoadworthyNow: false,
          })
        }
        onApproveRoadworthy={(id) => approveVehicleRoadworthy(id, actorName)}
      />
    </PageContainer>
  );
}
