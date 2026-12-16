import { Suspense, lazy, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConversationsStore } from '@/stores/conversations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

const ConversationAnalytics = lazy(() =>
  import('@/components/conversations/analytics/ConversationAnalytics').then((m) => ({
    default: m.ConversationAnalytics,
  })),
);

export default function ConversationAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allCalls = useConversationsStore((s) => s.calls);

  const workspaceCalls = useMemo(
    () => allCalls.filter((c) => c.workspaceId === activeWorkspace.id),
    [allCalls, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px]">
      <PageHeader
        eyebrow={`Voice Intelligence · ${activeWorkspace.workspaceName}`}
        title="Conversation Analytics"
        description="Interactive simulated analytics derived consistently from workspace conversations, outcomes, languages, and tool executions."
        badgeLabel="Simulated Analytics"
        badgeTone="powder"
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

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-card bg-surface" aria-label="Loading charts" />
        }
      >
        <ConversationAnalytics calls={workspaceCalls} />
      </Suspense>
    </PageContainer>
  );
}
