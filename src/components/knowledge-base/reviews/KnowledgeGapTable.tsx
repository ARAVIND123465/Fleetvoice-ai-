import { CheckCircle2, FileEdit, HelpCircle } from 'lucide-react';
import type { KnowledgeDocument } from '@/types/document.types';
import type { KnowledgeGap } from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface KnowledgeGapTableProps {
  gaps: ReadonlyArray<KnowledgeGap>;
  availableDocs: ReadonlyArray<KnowledgeDocument>;
  onCreateFaqDraft: (gapId: string) => void;
  onCreateDocDraft: (gapId: string) => void;
  onLinkExistingDoc: (gapId: string, docId: string) => void;
  onResolveGap: (gapId: string) => void;
}

export function KnowledgeGapTable({
  gaps,
  availableDocs,
  onCreateFaqDraft,
  onCreateDocDraft,
  onLinkExistingDoc,
  onResolveGap,
}: KnowledgeGapTableProps): JSX.Element {
  return (
    <section className="fv-card space-y-3 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Knowledge Gap Review Queue ({gaps.length})
          </strong>
        </div>
        <span className="text-[11px] text-navy-muted">
          Human authoring required — FleetVoice AI never auto-publishes policies.
        </span>
      </div>

      <div className="space-y-2.5">
        {gaps.map((gap) => (
          <article key={gap.id} className="rounded-xl border border-navy/10 bg-frost/65 p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-mono text-navy">{gap.id}</strong>
                  <StatusBadge
                    tone={
                      gap.status === 'Resolved'
                        ? 'success'
                        : gap.status === 'Draft Created'
                          ? 'powder'
                          : 'coral'
                    }
                  >
                    {gap.status}
                  </StatusBadge>
                  <span className="text-[11px] font-semibold text-navy">{gap.missingTopic}</span>
                </div>
                <p className="font-medium text-navy">"{gap.question}"</p>
                <p className="text-[11px] text-navy-muted">
                  Agent: {gap.relatedAgentName} · Category: {gap.suggestedCategory} · Owner:{' '}
                  {gap.assignedOwner} · {gap.reportedAt}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {gap.status === 'Open' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onCreateFaqDraft(gap.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                    >
                      <FileEdit className="h-3 w-3" aria-hidden="true" />
                      Create FAQ Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateDocDraft(gap.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                    >
                      Create SOP Draft
                    </button>
                    {availableDocs.length > 0 ? (
                      <select
                        aria-label={`Link existing document to ${gap.id}`}
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) onLinkExistingDoc(gap.id, e.target.value);
                        }}
                        className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] text-navy"
                      >
                        <option value="">Link existing SOP...</option>
                        {availableDocs.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.id}: {d.name.slice(0, 28)}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </>
                ) : null}

                {gap.status !== 'Resolved' ? (
                  <button
                    type="button"
                    onClick={() => onResolveGap(gap.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-success/30 bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success"
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Mark Resolved
                  </button>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
