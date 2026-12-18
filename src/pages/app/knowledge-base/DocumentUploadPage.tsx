import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentProcessing } from '@/hooks/useDocumentProcessing';
import { useAuthStore } from '@/stores/auth.store';
import { useDocumentProcessingStore } from '@/stores/documentProcessing.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DocumentProcessingTimeline } from '@/components/knowledge-base/processing/DocumentProcessingTimeline';
import { DocumentUploadPanel } from '@/components/knowledge-base/upload/DocumentUploadPanel';
import { KnowledgeSourceCards } from '@/components/knowledge-base/upload/KnowledgeSourceCards';

export default function DocumentUploadPage(): JSX.Element {
  useDocumentProcessing();

  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const registerUploadedDocumentMetadata = useKnowledgeBaseStore(
    (s) => s.registerUploadedDocumentMetadata,
  );
  const setDocumentProcessingStatus = useKnowledgeBaseStore((s) => s.setDocumentProcessingStatus);

  const jobs = useDocumentProcessingStore((s) => s.jobs);
  const enqueueDocumentJob = useDocumentProcessingStore((s) => s.enqueueDocumentJob);
  const retryFailedJob = useDocumentProcessingStore((s) => s.retryFailedJob);

  const [createdDocIds, setCreatedDocIds] = useState<string[]>([]);

  const wsKbs = useMemo(
    () =>
      allKbs.filter(
        (kb) => kb.workspaceId === activeWorkspace.id && kb.publicationStatus !== 'Archived',
      ),
    [allKbs, activeWorkspace.id],
  );
  const wsDocs = useMemo(
    () => allDocs.filter((d) => d.workspaceId === activeWorkspace.id),
    [allDocs, activeWorkspace.id],
  );
  const wsJobs = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.workspaceId === activeWorkspace.id &&
          (createdDocIds.includes(j.documentId) || j.currentStatus === 'Failed'),
      ),
    [jobs, activeWorkspace.id, createdDocIds],
  );

  return (
    <PageContainer className="max-w-[1320px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Document Ingestion (Simulated)`}
        title="Upload & Process Knowledge Sources"
        description="Register non-confidential SOP demonstration files in browser memory, run the 9-stage processing pipeline simulation, and submit Ready drafts for human review."
        badgeLabel="Memory Only · Max 10 MB"
        badgeTone="powder"
        actions={
          <Link
            to="/app/knowledge-base"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Knowledge Bases
          </Link>
        }
      />

      <DocumentUploadPanel
        knowledgeBases={wsKbs}
        existingDocuments={wsDocs}
        onRegisterUpload={({ values, files }) => {
          const duplicateWarnings: string[] = [];
          const nextIds: string[] = [];

          files.forEach((f, idx) => {
            const targetName = files.length > 1 || idx > 0 ? f.name : values.name.trim() || f.name;
            const { document, duplicateWarning } = registerUploadedDocumentMetadata({
              workspaceId: activeWorkspace.id,
              values: { ...values, name: targetName },
              fileSizeBytes: f.sizeBytes,
              fileSizeLabel: f.sizeLabel,
              uploadedBy: actorName,
            });
            if (duplicateWarning) duplicateWarnings.push(duplicateWarning);
            nextIds.push(document.id);
            enqueueDocumentJob(document, values.simulateProcessingFailure ? 2 : undefined);
          });

          setCreatedDocIds((prev) => [...nextIds, ...prev]);
          return { duplicateWarnings };
        }}
      />

      {wsJobs.length > 0 ? (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-navy">
            Active &amp; Recent Processing Pipelines ({wsJobs.length})
          </h2>
          {wsJobs.map((job) => (
            <div key={job.id} className="space-y-2">
              <DocumentProcessingTimeline
                job={job}
                onRetryJob={(docId) => {
                  const retried = retryFailedJob(docId);
                  if (retried) setDocumentProcessingStatus(docId, 'Ready');
                }}
              />
              <div className="flex justify-end">
                <Link
                  to={`/app/knowledge-base/documents/${job.documentId}`}
                  className="text-xs font-semibold text-coral-deep hover:underline"
                >
                  Open {job.documentId} Review &amp; Chunks →
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <KnowledgeSourceCards />
    </PageContainer>
  );
}
