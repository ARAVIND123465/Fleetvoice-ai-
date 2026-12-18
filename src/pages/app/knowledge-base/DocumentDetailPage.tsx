import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowLeft, History, Layers } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DocumentChunkViewer } from '@/components/knowledge-base/chunks/DocumentChunkViewer';
import {
  DocumentProcessingBadge,
  DocumentPublicationBadge,
} from '@/components/knowledge-base/documents/DocumentStatusBadge';
import { KnowledgeReviewPanel } from '@/components/knowledge-base/reviews/KnowledgeReviewPanel';
import { DocumentVersionHistory } from '@/components/knowledge-base/versions/DocumentVersionHistory';

const DocumentPreview = lazy(() => import('@/components/knowledge-base/documents/DocumentPreview'));

export default function DocumentDetailPage(): JSX.Element {
  const { documentId } = useParams<{ documentId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const allChunks = useKnowledgeBaseStore((s) => s.chunks);
  const toggleChunkExcludedInDraft = useKnowledgeBaseStore((s) => s.toggleChunkExcludedInDraft);
  const restoreDocumentVersionAsDraft = useKnowledgeBaseStore(
    (s) => s.restoreDocumentVersionAsDraft,
  );
  const clearDocumentSecurityFlag = useKnowledgeBaseStore((s) => s.clearDocumentSecurityFlag);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const [tab, setTab] = useState('overview');

  const doc = allDocs.find((d) => d.id === documentId && d.workspaceId === activeWorkspace.id);
  const docChunks = useMemo(
    () => (doc ? allChunks.filter((c) => c.documentId === doc.id) : []),
    [allChunks, doc],
  );
  const parentKb = doc ? allKbs.find((k) => k.id === doc.knowledgeBaseId) : undefined;

  if (!doc) {
    return (
      <PageContainer>
        <EmptyState
          title="Document not found"
          description="Select an existing document inside the active workspace."
          action={
            <Link to="/app/knowledge-base" className="btn-primary text-xs">
              Back to Knowledge Base
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${doc.id} · ${doc.sourceType} · ${doc.currentVersionNumber}`}
        title={doc.name}
        description={doc.description}
        badgeLabel={`${doc.publicationStatus} · ${doc.processingStatus}`}
        badgeTone={doc.publicationStatus === 'Published' ? 'success' : 'powder'}
        actions={
          <>
            <Link
              to={`/app/knowledge-base/${doc.knowledgeBaseId}/documents`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {parentKb?.name ?? 'Documents'}
            </Link>
            <Link
              to={`/app/knowledge-base/documents/${doc.id}/chunks`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Chunks ({docChunks.length})
            </Link>
            <Link
              to={`/app/knowledge-base/documents/${doc.id}/versions`}
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Versions ({doc.versions.length})
            </Link>
          </>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap gap-1">
          <TabsTrigger value="overview">Overview &amp; Review</TabsTrigger>
          <TabsTrigger value="preview">Document Preview</TabsTrigger>
          <TabsTrigger value="extracted">Extracted Text</TabsTrigger>
          <TabsTrigger value="chunks">Chunks ({docChunks.length})</TabsTrigger>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
          <TabsTrigger value="agents">
            Connected Agents ({doc.connectedAgentIds.length})
          </TabsTrigger>
          <TabsTrigger value="versions">Version History ({doc.versions.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity History ({doc.activityLog.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-5">
          <div className="fv-card grid grid-cols-2 gap-3 p-5 text-xs sm:grid-cols-4">
            <div>
              <span className="text-navy-muted">Language &amp; Size</span>
              <strong className="mt-0.5 block text-navy">
                {doc.language} · {doc.fileSizeLabel}
              </strong>
            </div>
            <div>
              <span className="text-navy-muted">Uploaded By / Date</span>
              <strong className="mt-0.5 block text-navy">
                {doc.uploadedBy} ({doc.uploadDate})
              </strong>
            </div>
            <div>
              <span className="text-navy-muted">Processing Status</span>
              <div className="mt-1">
                <DocumentProcessingBadge status={doc.processingStatus} />
              </div>
            </div>
            <div>
              <span className="text-navy-muted">Publication Status</span>
              <div className="mt-1">
                <DocumentPublicationBadge status={doc.publicationStatus} />
              </div>
            </div>
          </div>

          <KnowledgeReviewPanel
            document={doc}
            onClearSecurityFlag={(id) => clearDocumentSecurityFlag(id, actorName)}
          />
        </TabsContent>

        <TabsContent value="preview" className="mt-4">
          <Suspense fallback={<LoadingSkeleton />}>
            <DocumentPreview document={doc} />
          </Suspense>
        </TabsContent>

        <TabsContent value="extracted" className="mt-4">
          <div className="fv-card space-y-2 p-5 text-xs">
            <strong className="font-display text-base font-semibold text-navy">
              Extracted Demonstration Text (Simulated Fixture)
            </strong>
            <p className="text-[11px] text-navy-muted">
              Distinguished clearly from raw binary OCR parsing — no real external OCR engine
              connected.
            </p>
            <pre className="whitespace-pre-wrap rounded-xl border border-navy/10 bg-frost/75 p-4 font-mono text-[11px] text-navy">
              {doc.extractedText || 'No extracted text available.'}
            </pre>
          </div>
        </TabsContent>

        <TabsContent value="chunks" className="mt-4">
          <DocumentChunkViewer
            chunks={docChunks}
            showDocumentFilter={false}
            onToggleExcludeChunk={(cId) => toggleChunkExcludedInDraft(cId, actorName)}
          />
        </TabsContent>

        <TabsContent value="metadata" className="mt-4">
          <dl className="fv-card grid grid-cols-1 gap-4 p-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-navy-muted">Department</dt>
              <dd className="font-semibold text-navy">{doc.metadata.department}</dd>
            </div>
            <div>
              <dt className="text-navy-muted">Corridor Tag</dt>
              <dd className="font-semibold text-navy">{doc.metadata.corridorTag}</dd>
            </div>
            <div>
              <dt className="text-navy-muted">Effective Date &amp; Review Cycle</dt>
              <dd className="font-semibold text-navy">
                {doc.metadata.effectiveDate} ({doc.metadata.reviewCycleDays} days)
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Origin Note</dt>
              <dd className="font-semibold text-navy">{doc.metadata.sourceOriginNote}</dd>
            </div>
          </dl>
        </TabsContent>

        <TabsContent value="agents" className="mt-4">
          <div className="fv-card space-y-2 p-5 text-xs">
            <strong className="font-display text-base font-semibold text-navy">
              Connected Voice Agents ({doc.connectedAgentIds.length})
            </strong>
            {doc.connectedAgentIds.length === 0 ? (
              <p className="text-navy-muted">
                No Voice Agents currently attached to query this document.
              </p>
            ) : (
              <ul className="space-y-2">
                {doc.connectedAgentIds.map((agId) => {
                  const ag = allAgents.find((a) => a.id === agId);
                  return (
                    <li
                      key={agId}
                      className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/65 p-3"
                    >
                      <span className="font-semibold text-navy">{ag?.name ?? agId}</span>
                      <StatusBadge tone="powder">{ag?.status ?? 'Configured'}</StatusBadge>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="versions" className="mt-4">
          <DocumentVersionHistory
            versions={doc.versions}
            currentVersionNumber={doc.currentVersionNumber}
            onRestoreVersion={(verId) => restoreDocumentVersionAsDraft(doc.id, verId, actorName)}
          />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <div className="fv-card space-y-2 p-5 text-xs">
            <strong className="font-display text-base font-semibold text-navy">
              Document Activity Log
            </strong>
            {doc.activityLog.length === 0 ? (
              <p className="text-navy-muted">No recent simulated activities logged.</p>
            ) : (
              <ul className="space-y-2">
                {doc.activityLog.map((act) => (
                  <li key={act.id} className="rounded-xl border border-navy/10 bg-frost/65 p-3">
                    <div className="flex justify-between font-semibold text-navy">
                      <span>
                        {act.action} · {act.actor}
                      </span>
                      <span className="font-mono text-[10px] text-navy-muted">{act.timestamp}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-navy-muted">{act.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
