import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useKnowledgeRetrieval } from '@/hooks/useKnowledgeRetrieval';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { RetrievalPlayground } from '@/components/knowledge-base/retrieval/RetrievalPlayground';

export default function RetrievalPlaygroundPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { history } = useKnowledgeRetrieval();

  const wsHistory = history.filter((h) => h.query.workspaceId === activeWorkspace.id);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Interactive Testing`}
        title="RAG Retrieval Playground"
        description="Test multilingual SOP search, published-only enforcement, clickable document citations, missing-knowledge fallback, and prompt-injection quarantines."
        badgeLabel="Simulated Playground"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/knowledge-base"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Collections
            </Link>
            <Link
              to="/app/knowledge-base/analytics"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              View Retrieval Analytics
            </Link>
          </>
        }
      />

      <RetrievalPlayground />

      {wsHistory.length > 0 ? (
        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Session Simulated Retrieval History ({wsHistory.length})
          </strong>
          <ul className="space-y-2">
            {wsHistory.slice(0, 6).map((run) => (
              <li
                key={run.requestId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3"
              >
                <div>
                  <strong className="text-navy">"{run.query.question}"</strong>
                  <span className="mt-0.5 block text-[11px] text-navy-muted">
                    {run.requestId} · {run.timestamp} · {run.citations.length} citation(s)
                  </span>
                </div>
                <StatusBadge
                  tone={
                    run.status === 'Grounded Match'
                      ? 'success'
                      : run.status === 'Security Warning Flagged' ||
                          run.status === 'Insufficient Knowledge'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {run.status}
                </StatusBadge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PageContainer>
  );
}
