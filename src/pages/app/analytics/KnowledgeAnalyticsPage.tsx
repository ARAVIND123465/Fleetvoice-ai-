import { lazy, Suspense, useMemo } from 'react';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useRetrievalPlaygroundStore } from '@/stores/retrievalPlayground.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';

const KnowledgeAnalyticsPanel = lazy(
  () => import('@/components/knowledge-base/analytics/KnowledgeAnalyticsPanel'),
);

export default function KnowledgeAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const allChunks = useKnowledgeBaseStore((s) => s.chunks);
  const history = useRetrievalPlaygroundStore((s) => s.history);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const wsKbs = useMemo(
    () => allKbs.filter((k) => k.workspaceId === activeWorkspace.id),
    [allKbs, activeWorkspace.id],
  );
  const wsDocs = useMemo(
    () => allDocs.filter((d) => d.workspaceId === activeWorkspace.id),
    [allDocs, activeWorkspace.id],
  );
  const wsChunks = useMemo(
    () => allChunks.filter((c) => c.workspaceId === activeWorkspace.id),
    [allChunks, activeWorkspace.id],
  );
  const wsRuns = useMemo(
    () => history.filter((r) => r.query.workspaceId === activeWorkspace.id),
    [history, activeWorkspace.id],
  );
  const wsAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Knowledge Base & RAG Analytics"
        description="Published SOP coverage, review bottlenecks, and simulated retrieval match rates. Does not claim measured RAG embedding accuracy."
        activePath="/app/analytics/knowledge"
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <KnowledgeAnalyticsPanel
          knowledgeBases={wsKbs}
          documents={wsDocs}
          chunks={wsChunks}
          retrievalHistory={wsRuns}
          agents={wsAgents}
        />
      </Suspense>
    </PageContainer>
  );
}
