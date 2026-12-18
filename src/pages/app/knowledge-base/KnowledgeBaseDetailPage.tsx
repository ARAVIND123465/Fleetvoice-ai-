import { useMemo, useState } from 'react';
import { ArrowLeft, Bot, CheckCircle2, FileText, Save, Settings } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { FAQEditor } from '@/components/knowledge-base/faq/FAQEditor';
import { KnowledgeGapTable } from '@/components/knowledge-base/reviews/KnowledgeGapTable';

export default function KnowledgeBaseDetailPage(): JSX.Element {
  const { knowledgeBaseId } = useParams<{ knowledgeBaseId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const allFaqs = useKnowledgeBaseStore((s) => s.faqEntries);
  const allGaps = useKnowledgeBaseStore((s) => s.knowledgeGaps);
  const updateKnowledgeBase = useKnowledgeBaseStore((s) => s.updateKnowledgeBase);
  const createFaqEntry = useKnowledgeBaseStore((s) => s.createFaqEntry);
  const duplicateFaqEntry = useKnowledgeBaseStore((s) => s.duplicateFaqEntry);
  const transitionFaqStatus = useKnowledgeBaseStore((s) => s.transitionFaqStatus);
  const createDraftFromGap = useKnowledgeBaseStore((s) => s.createDraftFromGap);
  const linkGapToDocument = useKnowledgeBaseStore((s) => s.linkGapToDocument);
  const resolveKnowledgeGap = useKnowledgeBaseStore((s) => s.resolveKnowledgeGap);

  const kb = allKbs.find((k) => k.id === knowledgeBaseId && k.workspaceId === activeWorkspace.id);

  const [editName, setEditName] = useState(kb?.name ?? '');
  const [editDesc, setEditDesc] = useState(kb?.description ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  const kbDocs = useMemo(
    () =>
      kb
        ? allDocs.filter((d) => d.knowledgeBaseId === kb.id && d.workspaceId === activeWorkspace.id)
        : [],
    [allDocs, kb, activeWorkspace.id],
  );
  const kbFaqs = useMemo(
    () => (kb ? allFaqs.filter((f) => f.knowledgeBaseId === kb.id) : []),
    [allFaqs, kb],
  );
  const wsGaps = useMemo(
    () =>
      kb
        ? allGaps.filter(
            (g) => g.workspaceId === activeWorkspace.id && g.suggestedCategory === kb.category,
          )
        : [],
    [allGaps, kb, activeWorkspace.id],
  );

  if (!kb) {
    return (
      <PageContainer>
        <EmptyState
          title="Knowledge Base not found"
          description="Select an active collection inside the current workspace."
          action={
            <Link to="/app/knowledge-base" className="btn-primary text-xs">
              Back to Knowledge Bases
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${kb.id} · ${kb.category} · Owner: ${kb.owner}`}
        title={kb.name}
        description={kb.description}
        badgeLabel={`${kb.publicationStatus} · Simulated`}
        badgeTone={kb.publicationStatus === 'Published' ? 'success' : 'powder'}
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
              to={`/app/knowledge-base/${kb.id}/documents`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Documents ({kbDocs.length})
            </Link>
            <Link
              to={`/app/knowledge-base/${kb.id}/agents`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              Connected Agents ({kb.connectedAgentIds.length})
            </Link>
            <Link
              to={`/app/knowledge-base/${kb.id}/settings`}
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Chunking &amp; Retrieval Settings
            </Link>
          </>
        }
      />

      <section className="fv-card space-y-4 p-5 text-xs">
        <strong className="font-display text-base font-semibold text-navy">
          Edit Collection Metadata (Simulated)
        </strong>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Collection Title</span>
            <input
              type="text"
              aria-label="Edit collection title"
              value={editName || kb.name}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Description</span>
            <input
              type="text"
              aria-label="Edit collection description"
              value={editDesc || kb.description}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
        </div>
        <div className="flex items-center justify-between">
          {savedNotice ? (
            <span
              role="status"
              className="inline-flex items-center gap-1 font-semibold text-success"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Collection metadata updated cleanly.
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => {
              updateKnowledgeBase(kb.id, {
                name: (editName || kb.name).trim(),
                description: (editDesc || kb.description).trim(),
              });
              setSavedNotice(true);
            }}
            className="btn-primary inline-flex items-center gap-1.5 text-xs"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Collection Details
          </button>
        </div>
      </section>

      <FAQEditor
        faqs={kbFaqs}
        knowledgeBases={[kb]}
        onCreateFaq={(vals) => createFaqEntry(activeWorkspace.id, vals, actorName)}
        onDuplicateFaq={(id) => duplicateFaqEntry(id, actorName)}
        onTransitionStatus={transitionFaqStatus}
      />

      {wsGaps.length > 0 ? (
        <KnowledgeGapTable
          gaps={wsGaps}
          availableDocs={kbDocs}
          onCreateFaqDraft={(gapId) => createDraftFromGap(gapId, 'faq', actorName)}
          onCreateDocDraft={(gapId) => createDraftFromGap(gapId, 'document', actorName)}
          onLinkExistingDoc={linkGapToDocument}
          onResolveGap={resolveKnowledgeGap}
        />
      ) : null}
    </PageContainer>
  );
}
