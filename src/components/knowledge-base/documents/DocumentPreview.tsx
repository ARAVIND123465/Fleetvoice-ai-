import { AlertTriangle, FileText } from 'lucide-react';
import type { KnowledgeDocument } from '@/types/document.types';
import { DocumentProcessingBadge, DocumentPublicationBadge } from './DocumentStatusBadge';

interface DocumentPreviewProps {
  document: KnowledgeDocument;
}

export function DocumentPreview({ document }: DocumentPreviewProps): JSX.Element {
  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-navy" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            {document.name}
          </strong>
        </div>
        <div className="flex items-center gap-1.5">
          <DocumentProcessingBadge status={document.processingStatus} />
          <DocumentPublicationBadge status={document.publicationStatus} />
        </div>
      </div>

      {document.hasPromptInjectionFlag ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-coral-deep/40 bg-coral-soft/60 p-3 text-coral-ink"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
          <div>
            <strong className="block font-bold">
              Prompt-Injection Quarantine Active (Untrusted Text)
            </strong>
            <span>
              Simulated scanner flagged imperative instruction text inside this document. Treated
              strictly as untrusted data — never alters Voice Agent system instructions or human
              approval requirements.
            </span>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-navy/10 bg-powder-soft/35 p-3 text-[11px] text-navy">
        <strong>Simulated Preview Notice:</strong>{' '}
        {document.isBundledFixture
          ? 'Displaying bundled fictional logistics SOP fixture text.'
          : 'Displaying in-memory demonstration metadata & excerpt (no external file storage or real OCR).'}
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted">
          Operational Summary
        </span>
        <p className="leading-relaxed text-navy">{document.previewSummary}</p>
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted">
          Simulated Extracted Text Content
        </span>
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl border border-navy/10 bg-frost/80 p-4 font-mono text-[11px] leading-relaxed text-navy">
          {document.extractedText ||
            'No text extracted (Simulated processing failure or pending stage).'}
        </pre>
      </div>
    </section>
  );
}

export default DocumentPreview;
