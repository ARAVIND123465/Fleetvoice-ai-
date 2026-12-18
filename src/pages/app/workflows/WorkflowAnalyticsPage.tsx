import { lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkflowHistory } from '@/hooks/useWorkflowHistory';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const WorkflowAnalyticsPanel = lazy(
  () => import('@/components/workflows/analytics/WorkflowAnalyticsPanel'),
);

export default function WorkflowAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const wsExecutions = useWorkflowHistory();

  const wsWorkflows = allWorkflows.filter((w) => w.workspaceId === activeWorkspace.id);

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Automation Telemetry`}
        title="Workflow Analytics"
        description="Execution throughput, approval frequency, bounded retry rates, and failure breakdowns derived strictly from simulated workflow logs."
        badgeLabel="Illustrative Telemetry"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/workflows"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Workflows
            </Link>
            <Link
              to="/app/workflows/executions"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              Execution History
            </Link>
          </>
        }
      />

      <Suspense
        fallback={
          <div className="fv-card flex min-h-[320px] items-center justify-center p-6 text-xs text-navy-muted">
            Loading simulated workflow analytics charts...
          </div>
        }
      >
        <WorkflowAnalyticsPanel workflows={wsWorkflows} executions={wsExecutions} />
      </Suspense>
    </PageContainer>
  );
}
