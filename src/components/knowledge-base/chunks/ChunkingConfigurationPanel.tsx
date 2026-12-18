import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save, Scissors } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  chunkingConfigSchema,
  SUPPORTED_LANGUAGES,
  type ChunkingConfigValues,
} from '@/schemas/knowledgeBase.schema';
import { previewTextChunking } from '@/services/mockKnowledgeBase.service';
import type { ChunkingConfiguration } from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const STRATEGIES: ReadonlyArray<ChunkingConfiguration['strategy']> = [
  'Fixed-size chunking',
  'Recursive text splitting',
  'Section-based chunking',
  'Semantic chunking preview',
];

const DEFAULT_SAMPLE_SOP = `Section 1 — Vehicle Stopping Protocol:
When any heavy commercial vehicle reports mechanical failure, instruct the driver to pull completely clear of highway lanes and switch on four-way hazard flashers.

Section 2 — Dispatcher Sign-Off:
Collect shipment ID, cargo condition, and approximate toll location. Prepare a recovery option and wait for human dispatcher approval prior to dispatching a standby truck.`;

interface ChunkingConfigurationPanelProps {
  initialConfig: ChunkingConfiguration;
  onSaveConfig: (next: ChunkingConfiguration) => void;
}

export function ChunkingConfigurationPanel({
  initialConfig,
  onSaveConfig,
}: ChunkingConfigurationPanelProps): JSX.Element {
  const [sampleText, setSampleText] = useState(DEFAULT_SAMPLE_SOP);
  const [savedBanner, setSavedBanner] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ChunkingConfigValues>({
    resolver: zodResolver(chunkingConfigSchema),
    values: initialConfig,
  });

  const currentValues = watch();

  const previewSegments = useMemo(
    () => previewTextChunking(sampleText, currentValues),
    [sampleText, currentValues],
  );

  const onSubmit = (vals: ChunkingConfigValues) => {
    onSaveConfig(vals);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-5 text-xs lg:grid-cols-2">
      <form onSubmit={handleSubmit(onSubmit)} className="fv-card space-y-4 p-5">
        <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
          <div className="flex items-center gap-2">
            <Scissors className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <strong className="font-display text-base font-semibold text-navy">
              Chunking Strategy &amp; Split Rules
            </strong>
          </div>
          <StatusBadge tone="powder">Simulated Config</StatusBadge>
        </div>

        <label className="block space-y-1 font-semibold text-navy">
          <span>Chunking Strategy</span>
          <select
            {...register('strategy')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {STRATEGIES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        {currentValues.strategy === 'Semantic chunking preview' ? (
          <div className="rounded-xl border border-powder-deep/40 bg-powder-soft/40 p-2.5 text-[11px] text-navy">
            Future Capability Notice: Semantic chunking preview simulates topic boundaries visually
            without live embedding inference.
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 font-semibold text-navy">
            <span>Chunk Size (200–2400 chars)</span>
            <input
              type="number"
              {...register('chunkSizeChars')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.chunkSizeChars ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.chunkSizeChars.message}
              </span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Overlap (&lt; 50% size)</span>
            <input
              type="number"
              {...register('chunkOverlapChars')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.chunkOverlapChars ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.chunkOverlapChars.message}
              </span>
            ) : null}
          </label>
        </div>

        <label className="block space-y-1 font-semibold text-navy">
          <span>Language Preference</span>
          <select
            {...register('languagePreference')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-2 rounded-xl border border-navy/10 bg-frost/60 p-3">
          <label className="flex items-center gap-2 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('preserveSectionHeadings')}
              className="accent-coral"
            />
            Preserve Section Headings
          </label>
          <label className="flex items-center gap-2 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('preserveDocumentMetadata')}
              className="accent-coral"
            />
            Preserve Document &amp; Corridor Metadata
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          {savedBanner ? (
            <span role="status" className="font-semibold text-success">
              Saved simulated chunking config cleanly.
            </span>
          ) : (
            <span />
          )}
          <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Chunking Config
          </button>
        </div>
      </form>

      <div className="fv-card space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <strong className="font-display text-base font-semibold text-navy">
            Live Chunk Split Preview
          </strong>
          <StatusBadge tone="powder">{previewSegments.length} Segments</StatusBadge>
        </div>

        <label className="block space-y-1 font-semibold text-navy">
          <span>Editable Sample SOP Text</span>
          <textarea
            rows={4}
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 p-2.5 font-mono text-[11px] text-navy"
          />
        </label>

        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {previewSegments.map((seg) => (
            <div key={seg.index} className="rounded-xl border border-navy/10 bg-frost/65 p-2.5">
              <div className="flex justify-between font-mono text-[10px] font-bold text-coral-deep">
                <span>
                  #{seg.index} · {seg.sectionTitle}
                </span>
                <span className="text-navy-muted">
                  {seg.charCount} chars (~{seg.estimatedTokenCount} est. tokens)
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-navy">{seg.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
