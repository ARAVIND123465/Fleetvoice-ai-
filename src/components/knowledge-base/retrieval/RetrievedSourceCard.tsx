import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SourceCitation } from '@/types/retrieval.types';

interface RetrievedSourceCardProps {
  citation: SourceCitation;
}

export function RetrievedSourceCard({ citation }: RetrievedSourceCardProps): JSX.Element {
  return (
    <article
      className={`rounded-xl border p-3 text-xs ${
        citation.flaggedPromptInjection
          ? 'border-coral bg-coral/15 text-frost'
          : 'border-frost/15 bg-surface/5 text-frost/90'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-powder">{citation.documentTitle}</strong>
        <span className="font-mono text-[10px] text-frost/70">
          {citation.documentVersion} · {citation.publicationStatus}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-powder">
        <span>{citation.sectionReference}</span>
        <span>Keyword Match: {citation.mockScore}</span>
      </div>
      {citation.flaggedPromptInjection ? (
        <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-coral/20 px-2 py-0.5 text-[10px] font-semibold text-coral">
          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
          Prompt Injection Blocked
        </p>
      ) : null}
      <p className="mt-2 rounded-lg border border-frost/10 bg-navy/60 p-2 text-[11px] leading-relaxed">
        {citation.excerpt}
      </p>
      <div className="mt-2 flex justify-end">
        <Link
          to={`/app/knowledge-base/documents/${citation.documentId}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-powder hover:text-frost"
        >
          Inspect Source Document
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
