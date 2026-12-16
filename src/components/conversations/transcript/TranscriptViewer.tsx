import { useMemo, useState } from 'react';
import { Check, Copy, Languages, Maximize2, Minimize2 } from 'lucide-react';
import type { TranscriptEntry } from '@/types/call.types';
import { cn } from '@/lib/utils';
import { TranscriptSearch } from './TranscriptSearch';

interface TranscriptViewerProps {
  entries: ReadonlyArray<TranscriptEntry>;
  highlightedSeconds?: number | null;
  darkSurface?: boolean;
}

function HighlightMatch({ text, query }: { text: string; query: string }): JSX.Element {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-coral px-0.5 text-navy">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function TranscriptViewer({
  entries,
  highlightedSeconds = null,
  darkSurface = false,
}: TranscriptViewerProps): JSX.Element {
  const [query, setQuery] = useState('');
  const [showTranslations, setShowTranslations] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.text.toLowerCase().includes(q) ||
        e.englishTranslation.toLowerCase().includes(q) ||
        e.speaker.toLowerCase().includes(q),
    );
  }, [entries, query]);

  const handleCopy = (): void => {
    const plain = entries
      .map((e) => `[${e.timestamp}] ${e.speaker}: ${e.text} (${e.englishTranslation})`)
      .join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(plain).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTranslations((p) => !p)}
            aria-pressed={showTranslations}
            className={cn(
              'inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold',
              darkSurface
                ? 'border-frost/20 bg-surface/10 text-frost'
                : 'border-navy/15 bg-frost text-navy',
            )}
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {showTranslations ? 'Hide English Translation' : 'Show English Translation'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              'inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold',
              darkSurface
                ? 'border-frost/20 bg-surface/10 text-frost'
                : 'border-navy/15 bg-frost text-navy',
            )}
          >
            {copied ? (
              <Check className="h-3 w-3 text-success" aria-hidden="true" />
            ) : (
              <Copy className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          aria-label={expanded ? 'Collapse transcript view' : 'Expand transcript view'}
          className={cn(
            'inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold',
            darkSurface
              ? 'border-frost/20 bg-surface/10 text-powder hover:text-frost'
              : 'border-navy/15 bg-frost text-navy',
          )}
        >
          {expanded ? (
            <Minimize2 className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{expanded ? 'Compact' : 'Expand'}</span>
        </button>
      </div>

      <TranscriptSearch
        query={query}
        onChange={setQuery}
        matchCount={filteredEntries.length}
        darkSurface={darkSurface}
      />

      <div
        className={cn(
          'space-y-2.5 overflow-y-auto pr-1',
          expanded ? 'max-h-[540px]' : 'max-h-[290px]',
        )}
      >
        {filteredEntries.length === 0 ? (
          <div
            className={cn(
              'rounded-xl border p-5 text-center text-xs',
              darkSurface
                ? 'border-frost/15 bg-surface/5 text-powder'
                : 'border-navy/10 bg-frost/60 text-navy-muted',
            )}
          >
            No transcript turns available or match your search filter.
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isSynced =
              highlightedSeconds !== null &&
              Math.abs(highlightedSeconds - entry.secondsOffset) <= 8;

            return (
              <div
                key={entry.id}
                className={cn(
                  'rounded-xl border p-3 text-xs transition-colors',
                  darkSurface
                    ? entry.speaker === 'AI Agent'
                      ? 'border-frost/15 bg-surface/10 text-frost'
                      : 'border-coral/35 bg-coral/15 text-frost'
                    : entry.speaker === 'AI Agent'
                      ? 'border-navy/10 bg-frost/75 text-navy'
                      : 'border-powder-deep/35 bg-powder-soft/45 text-navy',
                  isSynced && 'ring-2 ring-coral',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <span className={darkSurface ? 'text-powder' : 'text-navy-muted'}>
                    {entry.speaker} · {entry.language}
                  </span>
                  <span className={darkSurface ? 'text-powder/80' : 'text-navy-muted'}>
                    {entry.timestamp} · {entry.confidencePct}% confidence (Sim)
                  </span>
                </div>

                <p className="mt-1.5 leading-relaxed">
                  <HighlightMatch text={entry.text} query={query} />
                </p>

                {showTranslations && entry.englishTranslation !== entry.text ? (
                  <p
                    className={cn(
                      'mt-1.5 border-t pt-1.5 text-[11px] italic',
                      darkSurface
                        ? 'border-frost/10 text-powder'
                        : 'border-navy/10 text-navy-muted',
                    )}
                  >
                    EN Translation (Simulated):{' '}
                    <HighlightMatch text={entry.englishTranslation} query={query} />
                  </p>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
