import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useWorkflowEditor } from '@/hooks/useWorkflowEditor';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { WorkflowEditor } from '@/components/workflows/editor/WorkflowEditor';

export default function WorkflowEditorPage(): JSX.Element {
  const { workflowId } = useParams<{ workflowId: string }>();
  const { workflow } = useWorkflowEditor(workflowId);

  if (!workflow) {
    return (
      <PageContainer>
        <EmptyState
          title="Workflow editor unavailable"
          description="The requested workflow ID was not found in the active workspace."
          action={
            <Link to="/app/workflows" className="btn-primary text-xs">
              Back to Workflows
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1440px] space-y-4">
      <div className="flex items-center justify-between text-xs">
        <Link
          to={`/app/workflows/${workflow.id}`}
          className="inline-flex items-center gap-1.5 font-semibold text-navy hover:text-coral-deep"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to {workflow.id} Overview
        </Link>
        <span className="font-mono text-navy-muted">
          Frontend Visual Automation Studio · No real external triggers or schedules active
        </span>
      </div>

      <WorkflowEditor workflow={workflow} />
    </PageContainer>
  );
}
