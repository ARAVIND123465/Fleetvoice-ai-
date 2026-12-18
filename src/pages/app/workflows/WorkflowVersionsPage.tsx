import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Edit3 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { WorkflowVersionHistory } from '@/components/workflows/versions/WorkflowVersionHistory';

export default function WorkflowVersionsPage(): JSX.Element {
  const { workflowId } = useParams<{ workflowId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const restoreVersionAsDraft = useWorkflowsStore((s) => s.restoreVersionAsDraft);
  const [restoreFeedback, setRestoreFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const workflow = allWorkflows.find(
    (w) => w.id === workflowId && w.workspaceId === activeWorkspace.id,
  );

  if (!workflow) {
    return (
      <PageContainer>
        <EmptyState
          title="Version history unavailable"
          description="Select an existing workflow from the Automation Studio directory."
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
    <PageContainer className="max-w-[1200px] space-y-6">
      <PageHeader
        eyebrow={`${workflow.id} · Immutable Release Audit · v${workflow.currentVersionNumber}`}
        title={`Version History — ${workflow.name}`}
        description="Published versions are immutable snapshots. Restoring an earlier snapshot creates a new editable Draft without mutating historical releases."
        badgeLabel={`${workflow.versions.length} Snapshots`}
        badgeTone="powder"
        actions={
          <>
            <Link
              to={`/app/workflows/${workflow.id}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Overview
            </Link>
            <Link
              to={`/app/workflows/${workflow.id}/editor`}
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Open Visual Editor
            </Link>
          </>
        }
      />

      {restoreFeedback ? (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            restoreFeedback.ok
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-coral/35 bg-coral-soft text-coral-deep'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {restoreFeedback.message}
          </span>
          {restoreFeedback.ok ? (
            <Link to={`/app/workflows/${workflow.id}/editor`} className="underline hover:text-navy">
              Edit Restored Draft in Studio
            </Link>
          ) : null}
        </div>
      ) : null}

      <WorkflowVersionHistory
        versions={workflow.versions}
        currentVersionNumber={workflow.currentVersionNumber}
        onRestoreVersion={(versionId) => {
          const result = restoreVersionAsDraft(workflow.id, versionId, actorName);
          if (result.ok) {
            setRestoreFeedback({
              ok: true,
              message: 'Restored selected snapshot as a new editable Draft version.',
            });
          } else {
            setRestoreFeedback({
              ok: false,
              message: result.error ?? 'Failed to restore workflow version.',
            });
          }
        }}
      />
    </PageContainer>
  );
}
