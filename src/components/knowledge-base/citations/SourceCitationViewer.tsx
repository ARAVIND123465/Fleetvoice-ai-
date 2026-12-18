import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SourceCitation } from '@/types/retrieval.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface SourceCitationViewerProps {
  citations: ReadonlyArray<SourceCitation>;
  selectedCitationIndex?: number | null;
  onSelectCitation?: (citation: SourceCitation) => void;
}

export function SourceCitationViewer({
  citations,
  selectedCitationIndex,
  onSelectCitation,
}: SourceCitationViewerProps): JSX.Element {
  if (citations.length === 0) {
    return (
      <p className="rounded-xl border border-frost/15 bg-surface/5 p-3 text-xs text-powder">
        No approved citations returned for this query.
      </p>
    );
  }

  return (
    <ul className="space-y-2 text-xs">
      {citations.map((cit) => {
        const active = selectedCitationIndex === cit.citationIndex;
        return (
          <li key={`${cit.chunkId}-${cit.citationIndex}`}>
            <div
              className={`rounded-xl border p-3 transition-colors ${
                cit.flaggedPromptInjection
                  ? 'border-coral bg-coral/15 text-frost'
                  : active
                    ? 'border-powder bg-surface/15 text-frost'
                    : 'border-frost/15 bg-surface/5 text-frost/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCitation?.(cit)}
                  className="text-left font-semibold text-powder hover:text-frost hover:underline"
                >
                  [{cit.citationIndex}] {cit.sectionReference}
                </button>
                <div className="flex items-center gap-1.5">
                  <StatusBadge tone={cit.flaggedPromptInjection ? 'coral' : 'powder'}>
                    Mock Score: {cit.mockScore}
                  </StatusBadge>
                  <Link
                    to={`/app/knowledge-base/documents/${cit.documentId}`}
                    className="inline-flex items-center gap-1 rounded bg-frost/10 px-2 py-0.5 text-[10px] font-semibold text-frost hover:bg-frost/20"
                  >
                    {cit.documentVersion}
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {cit.flaggedPromptInjection ? (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-coral">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Flagged Untrusted Content (Blocked from Policy Action)
                </p>
              ) : null}

              <p className="mt-1.5 text-[11px] leading-relaxed text-frost/85">{cit.excerpt}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
