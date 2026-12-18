import { lazy, Suspense, useMemo } from 'react';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsDataTable } from '@/components/analytics/dashboard/AnalyticsDataTable';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { AnalyticsKPICard } from '@/components/analytics/dashboard/AnalyticsKPICard';

const IncidentAnalyticsPanel = lazy(
  () => import('@/components/incidents/analytics/IncidentAnalyticsPanel'),
);

export default function IncidentAnalyticsPage(): JSX.Element {
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const incidents = useIncidentsStore((s) => s.incidents);
  const plans = useIncidentsStore((s) => s.recoveryPlans);
  const escalations = useIncidentsStore((s) => s.escalations);
  const policies = useIncidentsStore((s) => s.slaPolicies);
  const approvals = useApprovalsStore((s) => s.requests);

  const wsIncidents = useMemo(
    () => incidents.filter((i) => i.workspaceId === activeWorkspace.id),
    [incidents, activeWorkspace.id],
  );
  const wsPlans = useMemo(
    () => plans.filter((p) => p.workspaceId === activeWorkspace.id),
    [plans, activeWorkspace.id],
  );
  const wsEscalations = useMemo(
    () => escalations.filter((e) => e.workspaceId === activeWorkspace.id),
    [escalations, activeWorkspace.id],
  );
  const wsApprovals = useMemo(
    () => approvals.filter((a) => a.workspaceId === activeWorkspace.id),
    [approvals, activeWorkspace.id],
  );

  const rows = useMemo(
    () =>
      wsIncidents.map((i) => ({
        id: i.id,
        cells: [
          i.id,
          i.category,
          i.severity,
          i.status,
          i.rootCauseReview.humanReviewedConclusion
            ? 'Confirmed Cause Recorded'
            : 'Suspected Factor Only',
          i.region,
        ],
        linkTo: `/app/incidents/${i.id}`,
      })),
    [wsIncidents],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Consolidated Incident Intelligence"
        description="Severity breakdown, SLA adherence, human approvals, and recovery outcomes across workspace records. Confirmed root causes are strictly separated from suspected factors."
        activePath="/app/analytics/incidents"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <AnalyticsKPICard metric={summary.metrics.avgIncidentResolutionTime} />
        <AnalyticsKPICard metric={summary.metrics.humanEscalationRate} />
        <AnalyticsKPICard metric={summary.metrics.workflowSuccessRate} />
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <IncidentAnalyticsPanel
          incidents={wsIncidents}
          recoveryPlans={wsPlans}
          approvals={wsApprovals}
          escalations={wsEscalations}
          policies={policies}
        />
      </Suspense>

      <AnalyticsDataTable
        title="Incident Cause Verification & Records"
        headers={[
          'Incident',
          'Category',
          'Severity',
          'Status',
          'Evidence Classification',
          'Region',
        ]}
        rows={rows}
      />
    </PageContainer>
  );
}
