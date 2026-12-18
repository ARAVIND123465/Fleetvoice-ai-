import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ApprovalDetailPanel } from '@/components/approvals/ApprovalDetailPanel';

export default function ApprovalDetailPage(): JSX.Element {
  const { approvalId } = useParams<{ approvalId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const currentRole = useAuthStore((s) => s.user.role);

  const allRequests = useApprovalsStore((s) => s.requests);
  const decideApproval = useApprovalsStore((s) => s.decideApproval);
  const reassignApproval = useApprovalsStore((s) => s.reassignApproval);
  const executeApprovedAction = useApprovalsStore((s) => s.executeApprovedAction);

  const request = useMemo(
    () => allRequests.find((r) => r.id === approvalId && r.workspaceId === activeWorkspace.id),
    [allRequests, approvalId, activeWorkspace.id],
  );

  if (!request) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated approval request not found"
          description="The requested approval ID does not exist in the active workspace."
          action={
            <Link to="/app/approvals" className="btn-primary text-xs">
              Back to Approval Center
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${request.id} · ${request.category}`}
        title={request.title}
        description={`${request.description} · Requested by ${request.requestedBy}`}
        badgeLabel={`${request.status} · Simulated`}
        badgeTone={
          request.status === 'Approved'
            ? 'success'
            : request.status === 'Rejected' || request.status === 'Expired'
              ? 'coral'
              : 'powder'
        }
        actions={
          <Link
            to="/app/approvals"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Approvals
          </Link>
        }
      />

      <ApprovalDetailPanel
        request={request}
        currentRole={currentRole}
        onDecide={(id, action, reasonOrNote) =>
          decideApproval({
            approvalId: id,
            action,
            decidedBy: actorName,
            role: currentRole,
            reasonOrNote,
          })
        }
        onReassign={(id, newApprover) => reassignApproval(id, newApprover, actorName, currentRole)}
        onExecuteApproved={(id, simFail) => executeApprovedAction(id, actorName, simFail)}
      />
    </PageContainer>
  );
}
