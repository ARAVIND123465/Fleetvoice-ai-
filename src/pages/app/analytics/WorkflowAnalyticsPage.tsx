import { lazy, Suspense, useMemo } from 'react';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { AnalyticsKPICard } from '@/components/analytics/dashboard/AnalyticsKPICard';

const WorkflowAnalyticsPanel = lazy(
  () => import('@/components/workflows/analytics/WorkflowAnalyticsPanel'),
);

export default function WorkflowAnalyticsPage(): JSX.Element {
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const workflows = useWorkflowsStore((s) => s.workflows);
  const executions = useWorkflowExecutionStore((s) => s.executions);

  const wsWorkflows = useMemo(
    () => workflows.filter((w) => w.workspaceId === activeWorkspace.id),
    [workflows, activeWorkspace.id],
  );
  const wsExecutions = useMemo(
    () => executions.filter((e) => e.workspaceId === activeWorkspace.id),
    [executions, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Workflow Automation Analytics"
        description="Simulated workflow execution throughput, retry frequencies, failure diagnostics, and approval holds (proposed actions never count as completed automation)."
        activePath="/app/analytics/workflows"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <AnalyticsKPICard metric={summary.metrics.workflowSuccessRate} />
        <AnalyticsKPICard metric={summary.metrics.avgIncidentResolutionTime} />
        <AnalyticsKPICard metric={summary.metrics.estimatedOperationalTimeSavings} />
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <WorkflowAnalyticsPanel workflows={wsWorkflows} executions={wsExecutions} />
      </Suspense>
    </PageContainer>
  );
}
