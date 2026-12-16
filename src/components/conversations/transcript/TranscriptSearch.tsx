import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TranscriptSearchProps {
  query: string;
  onChange: (val: string) => void;
  matchCount: number;
  darkSurface?: boolean;
}

export function TranscriptSearch({
  query,
  onChange,
  matchCount,
  darkSurface = false,
}: TranscriptSearchProps): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[180px] flex-1">
        <Search
          className={cn(
            'pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2',
            darkSurface ? 'text-powder' : 'text-navy-muted',
          )}
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search conversation transcript"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search original text or English translation…"
          className={cn(
            'min-h-[36px] w-full rounded-xl border pl-8 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
            darkSurface
              ? 'border-frost/20 bg-navy-mid text-frost placeholder:text-powder/60'
              : 'border-navy/15 bg-frost text-navy',
          )}
        />
      </div>

      {query.trim() ? (
        <span
          className={cn(
            'text-[11px] font-semibold',
            darkSurface ? 'text-powder' : 'text-navy-muted',
          )}
        >
          {matchCount} match{matchCount === 1 ? '' : 'es'}
        </span>
      ) : null}
    </div>
  );
}
