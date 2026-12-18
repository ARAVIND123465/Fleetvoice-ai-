import { Suspense, lazy, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const IncidentAnalyticsPanel = lazy(
  () => import('@/components/incidents/analytics/IncidentAnalyticsPanel'),
);

export default function IncidentAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allIncidents = useIncidentsStore((s) => s.incidents);
  const allPlans = useIncidentsStore((s) => s.recoveryPlans);
  const allEscalations = useIncidentsStore((s) => s.escalations);
  const policies = useIncidentsStore((s) => s.slaPolicies);
  const allApprovals = useApprovalsStore((s) => s.requests);

  const wsIncidents = useMemo(
    () => allIncidents.filter((i) => i.workspaceId === activeWorkspace.id),
    [allIncidents, activeWorkspace.id],
  );
  const wsPlans = useMemo(
    () => allPlans.filter((p) => p.workspaceId === activeWorkspace.id),
    [allPlans, activeWorkspace.id],
  );
  const wsEscalations = useMemo(
    () => allEscalations.filter((e) => e.workspaceId === activeWorkspace.id),
    [allEscalations, activeWorkspace.id],
  );
  const wsApprovals = useMemo(
    () => allApprovals.filter((a) => a.workspaceId === activeWorkspace.id),
    [allApprovals, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Operational Trends`}
        title="Incident & Recovery Analytics"
        description="Illustrative incident category, severity, SLA target compliance, recovery step success, and approval metrics computed from workspace records."
        badgeLabel="Illustrative Simulation Metrics"
        badgeTone="powder"
        actions={
          <Link
            to="/app/incidents"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Command Center
          </Link>
        }
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <IncidentAnalyticsPanel
          incidents={wsIncidents}
          recoveryPlans={wsPlans}
          approvals={wsApprovals}
          escalations={wsEscalations}
          policies={policies}
        />
      </Suspense>
    </PageContainer>
  );
}
