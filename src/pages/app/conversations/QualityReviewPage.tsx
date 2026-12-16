import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConversationsStore } from '@/stores/conversations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { QualityReviewForm } from '@/components/conversations/quality/QualityReviewForm';
import { ConversationSummary } from '@/components/conversations/summaries/ConversationSummary';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export default function QualityReviewPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allCalls = useConversationsStore((s) => s.calls);

  const workspaceCalls = useMemo(
    () => allCalls.filter((c) => c.workspaceId === activeWorkspace.id),
    [allCalls, activeWorkspace.id],
  );
  const [selectedId, setSelectedId] = useState<string>(workspaceCalls[0]?.id ?? '');

  const activeCall = workspaceCalls.find((c) => c.id === selectedId) ?? workspaceCalls[0] ?? null;

  return (
    <PageContainer className="max-w-[1320px]">
      <PageHeader
        eyebrow={`Voice Intelligence · ${activeWorkspace.workspaceName}`}
        title="Conversation Quality Review"
        description="Evaluate greeting quality, driver safety checks, identity verification, tool correctness, and approval compliance."
        badgeLabel="Human QA Scorecard"
        badgeTone="coral"
        actions={
          <Link
            to="/app/conversations"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Conversation History
          </Link>
        }
      />

      {!activeCall ? (
        <EmptyState
          title="No conversations to review"
          description="Create or select a simulated workspace conversation first."
        />
      ) : (
        <div className="space-y-5">
          <div className="fv-card flex flex-wrap items-center gap-3 p-4">
            <label
              htmlFor="qa-select-conversation"
              className="text-xs font-bold uppercase tracking-wider text-navy-muted"
            >
              Select Simulated Conversation
            </label>
            <select
              id="qa-select-conversation"
              value={activeCall.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="min-h-[38px] min-w-[260px] flex-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
            >
              {workspaceCalls.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} · {c.callerName} ({c.purpose} · {c.language})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.2fr_1fr]">
            <div className="fv-card p-5">
              <QualityReviewForm conversationId={activeCall.id} workspaceId={activeWorkspace.id} />
            </div>

            <ConversationSummary summary={activeCall.summary} />
          </div>
        </div>
      )}
    </PageContainer>
  );
}
