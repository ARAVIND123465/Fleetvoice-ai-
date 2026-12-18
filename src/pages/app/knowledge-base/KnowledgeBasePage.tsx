import { useMemo, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageContainer } from '@/components/shared/PageContainer';
import { KnowledgeDashboard } from '@/components/knowledge-base/dashboard/KnowledgeDashboard';
import { FAQEditor } from '@/components/knowledge-base/faq/FAQEditor';
import { KnowledgeGapTable } from '@/components/knowledge-base/reviews/KnowledgeGapTable';

export default function KnowledgeBasePage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const allFaqs = useKnowledgeBaseStore((s) => s.faqEntries);
  const allGaps = useKnowledgeBaseStore((s) => s.knowledgeGaps);
  const createFaqEntry = useKnowledgeBaseStore((s) => s.createFaqEntry);
  const duplicateFaqEntry = useKnowledgeBaseStore((s) => s.duplicateFaqEntry);
  const transitionFaqStatus = useKnowledgeBaseStore((s) => s.transitionFaqStatus);
  const createDraftFromGap = useKnowledgeBaseStore((s) => s.createDraftFromGap);
  const linkGapToDocument = useKnowledgeBaseStore((s) => s.linkGapToDocument);
  const resolveKnowledgeGap = useKnowledgeBaseStore((s) => s.resolveKnowledgeGap);

  const [tab, setTab] = useState('collections');

  const wsKbs = useMemo(
    () => allKbs.filter((k) => k.workspaceId === activeWorkspace.id),
    [allKbs, activeWorkspace.id],
  );
  const wsDocs = useMemo(
    () => allDocs.filter((d) => d.workspaceId === activeWorkspace.id),
    [allDocs, activeWorkspace.id],
  );
  const wsFaqs = useMemo(
    () => allFaqs.filter((f) => f.workspaceId === activeWorkspace.id),
    [allFaqs, activeWorkspace.id],
  );
  const wsGaps = useMemo(
    () => allGaps.filter((g) => g.workspaceId === activeWorkspace.id),
    [allGaps, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-2">
          <TabsTrigger value="collections">Collections &amp; Overview ({wsKbs.length})</TabsTrigger>
          <TabsTrigger value="faqs">Multilingual FAQs ({wsFaqs.length})</TabsTrigger>
          <TabsTrigger value="gaps">Knowledge Gaps ({wsGaps.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="collections">
          <KnowledgeDashboard />
        </TabsContent>

        <TabsContent value="faqs">
          <FAQEditor
            faqs={wsFaqs}
            knowledgeBases={wsKbs}
            onCreateFaq={(vals) => createFaqEntry(activeWorkspace.id, vals, actorName)}
            onDuplicateFaq={(id) => duplicateFaqEntry(id, actorName)}
            onTransitionStatus={transitionFaqStatus}
          />
        </TabsContent>

        <TabsContent value="gaps">
          <KnowledgeGapTable
            gaps={wsGaps}
            availableDocs={wsDocs}
            onCreateFaqDraft={(gapId) => createDraftFromGap(gapId, 'faq', actorName)}
            onCreateDocDraft={(gapId) => createDraftFromGap(gapId, 'document', actorName)}
            onLinkExistingDoc={linkGapToDocument}
            onResolveGap={resolveKnowledgeGap}
          />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
