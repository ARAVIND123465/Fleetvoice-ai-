import { lazy, Suspense, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useRetrievalPlaygroundStore } from '@/stores/retrievalPlayground.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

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
    <PageContainer className="max-w-[1400px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Knowledge Telemetry`}
        title="Knowledge Analytics & Coverage"
        description="Collection distribution, publication governance split, retrieval outcomes, and gap visibility computed strictly from mock workspace fixtures."
        badgeLabel="Illustrative Telemetry"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/knowledge-base"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Knowledge Bases
            </Link>
            <Link
              to="/app/knowledge-base/playground"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              Open Playground
            </Link>
          </>
        }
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
