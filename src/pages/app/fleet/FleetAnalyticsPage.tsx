import { Suspense, lazy, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const FleetAnalyticsPanel = lazy(() => import('@/components/fleet/analytics/FleetAnalyticsPanel'));

export default function FleetAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allVehicles = useFleetStore((s) => s.vehicles);
  const allMaint = useFleetStore((s) => s.maintenance);

  const wsVehicles = useMemo(
    () => allVehicles.filter((v) => v.workspaceId === activeWorkspace.id),
    [allVehicles, activeWorkspace.id],
  );
  const wsMaint = useMemo(
    () => allMaint.filter((m) => m.workspaceId === activeWorkspace.id),
    [allMaint, activeWorkspace.id],
  );
  const wsIncidents = useMemo(
    () => MOCK_CONTROL_TOWER_INCIDENTS.filter((i) => i.workspaceId === activeWorkspace.id),
    [activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Fleet Intelligence`}
        title="Fleet Operations Analytics"
        description="Illustrative fleet utilization, availability, service frequency, and estimated maintenance costs derived from active workspace fixtures."
        badgeLabel="Illustrative Analytics"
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

      <Suspense fallback={<LoadingSkeleton />}>
        <FleetAnalyticsPanel vehicles={wsVehicles} maintenance={wsMaint} incidents={wsIncidents} />
      </Suspense>
    </PageContainer>
  );
}
