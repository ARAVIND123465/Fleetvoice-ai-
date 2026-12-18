import { useState } from 'react';
import { Save, SlidersHorizontal } from 'lucide-react';
import type { RetrievalConfiguration, SearchStrategy } from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const STRATEGIES: ReadonlyArray<SearchStrategy> = [
  'Keyword search',
  'Vector similarity preview',
  'Hybrid search preview',
  'Reranking preview',
];

interface RetrievalConfigurationPanelProps {
  config: RetrievalConfiguration;
  onSave: (next: RetrievalConfiguration) => void;
}

export function RetrievalConfigurationPanel({
  config,
  onSave,
}: RetrievalConfigurationPanelProps): JSX.Element {
  const [draft, setDraft] = useState<RetrievalConfiguration>(config);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onSave(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Retrieval &amp; Grounding Guardrails
          </strong>
        </div>
        <StatusBadge tone="powder">Deterministic Keyword Simulation</StatusBadge>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Top-K Passages (1–12)</span>
          <input
            type="number"
            min={1}
            max={12}
            value={draft.topK}
            onChange={(e) => setDraft({ ...draft, topK: Number(e.target.value) || 4 })}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Minimum Mock Score Threshold</span>
          <input
            type="number"
            step="0.05"
            min={0.1}
            max={0.95}
            value={draft.minRelevanceThreshold}
            onChange={(e) =>
              setDraft({ ...draft, minRelevanceThreshold: Number(e.target.value) || 0.35 })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Search Strategy</span>
          <select
            value={draft.searchStrategy}
            onChange={(e) =>
              setDraft({ ...draft, searchStrategy: e.target.value as SearchStrategy })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {STRATEGIES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Max Context Window (Chars)</span>
          <input
            type="number"
            value={draft.maxContextSizeChars}
            onChange={(e) =>
              setDraft({ ...draft, maxContextSizeChars: Number(e.target.value) || 3200 })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy md:col-span-2">
          <span>Missing Knowledge Fallback Behavior</span>
          <select
            value={draft.fallbackBehavior}
            onChange={(e) =>
              setDraft({
                ...draft,
                fallbackBehavior: e.target.value as RetrievalConfiguration['fallbackBehavior'],
              })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="Insufficient information human review">
              Return "Insufficient information — human review required"
            </option>
            <option value="Escalate to shift dispatcher">Escalate query to Shift Dispatcher</option>
            <option value="Return top summary warning">
              Return conservative warning without fabricated policy
            </option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy">
          <input
            type="checkbox"
            checked={draft.publishedOnly}
            onChange={(e) => setDraft({ ...draft, publishedOnly: e.target.checked })}
            className="accent-coral"
          />
          Published-Only Retrieval (Exclude Drafts)
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy">
          <input
            type="checkbox"
            checked={draft.requireCitations}
            onChange={(e) => setDraft({ ...draft, requireCitations: e.target.checked })}
            className="accent-coral"
          />
          Require Verifiable Source Citations
        </label>
      </div>

      <div className="flex items-center justify-between pt-2">
        {saved ? (
          <span role="status" className="font-semibold text-success">
            Retrieval configuration updated cleanly.
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={handleSave}
          className="btn-primary inline-flex items-center gap-1.5 text-xs"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Retrieval Settings
        </button>
      </div>
    </div>
  );
}
