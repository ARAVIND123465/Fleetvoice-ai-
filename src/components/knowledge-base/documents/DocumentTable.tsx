import { AlertTriangle, Eye, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { KnowledgeDocument } from '@/types/document.types';
import type { KnowledgeBase } from '@/types/knowledgeBase.types';
import { DocumentProcessingBadge, DocumentPublicationBadge } from './DocumentStatusBadge';

interface DocumentTableProps {
  documents: ReadonlyArray<KnowledgeDocument>;
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  onQuickPreview?: (doc: KnowledgeDocument) => void;
}

export function DocumentTable({
  documents,
  knowledgeBases,
  onQuickPreview,
}: DocumentTableProps): JSX.Element {
  const kbNameById = new Map(knowledgeBases.map((k) => [k.id, k.name]));

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
              <th className="px-4 py-3 font-semibold">Document</th>
              <th className="px-4 py-3 font-semibold">Knowledge Base</th>
              <th className="px-4 py-3 font-semibold">Size &amp; Lang</th>
              <th className="px-4 py-3 font-semibold">Version</th>
              <th className="px-4 py-3 font-semibold">Processing Status</th>
              <th className="px-4 py-3 font-semibold">Publication Status</th>
              <th className="px-4 py-3 font-semibold">Chunks (Sim)</th>
              <th className="px-4 py-3 font-semibold">Uploaded / Review</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {documents.map((doc) => (
              <tr key={doc.id} className="hover:bg-frost/50">
                <td className="px-4 py-3">
                  <div className="flex items-start gap-1.5">
                    {doc.hasPromptInjectionFlag ? (
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral-deep"
                        aria-label="Prompt-injection warning flagged"
                      />
                    ) : null}
                    <div>
                      <Link
                        to={`/app/knowledge-base/documents/${doc.id}`}
                        className="font-semibold text-navy hover:text-coral-deep"
                      >
                        {doc.name}
                      </Link>
                      <p className="font-mono text-[10px] text-navy-muted">
                        {doc.id} · {doc.sourceType}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-navy-muted">
                  <Link
                    to={`/app/knowledge-base/${doc.knowledgeBaseId}`}
                    className="hover:text-navy"
                  >
                    {kbNameById.get(doc.knowledgeBaseId) ?? doc.knowledgeBaseId}
                  </Link>
                </td>
                <td className="px-4 py-3 text-navy">
                  <span className="block font-medium">{doc.language}</span>
                  <span className="text-[10px] text-navy-muted">{doc.fileSizeLabel}</span>
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-navy">
                  {doc.currentVersionNumber}
                </td>
                <td className="px-4 py-3">
                  <DocumentProcessingBadge status={doc.processingStatus} />
                </td>
                <td className="px-4 py-3">
                  <DocumentPublicationBadge status={doc.publicationStatus} />
                </td>
                <td className="px-4 py-3 font-mono text-navy">{doc.chunkCount}</td>
                <td className="px-4 py-3 text-[11px] text-navy-muted">
                  <span className="block text-navy">{doc.uploadedBy}</span>
                  <span>
                    Up {doc.uploadDate} · Rev {doc.nextReviewDate}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {onQuickPreview ? (
                      <button
                        type="button"
                        onClick={() => onQuickPreview(doc)}
                        aria-label={`Preview ${doc.name}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                      >
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        Preview
                      </button>
                    ) : null}
                    <Link
                      to={`/app/knowledge-base/documents/${doc.id}/chunks`}
                      className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                    >
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      Chunks
                    </Link>
                    <Link
                      to={`/app/knowledge-base/documents/${doc.id}`}
                      className="inline-flex items-center rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                    >
                      Inspect
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
