import { Search } from 'lucide-react';
import { useAppUIStore } from '@/stores/appUI.store';

export function GlobalSearch(): JSX.Element {
  const setCommandPaletteOpen = useAppUIStore((s) => s.setCommandPaletteOpen);

  return (
    <button
      type="button"
      onClick={() => setCommandPaletteOpen(true)}
      aria-label="Open global search and command palette"
      className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-navy/15 bg-frost px-3 py-1.5 text-xs font-medium text-navy-muted transition-colors hover:border-navy/25 hover:bg-surface hover:text-navy sm:min-w-[230px] sm:justify-between"
    >
      <span className="inline-flex items-center gap-2">
        <Search className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
        <span className="hidden sm:inline">Search vehicles, calls, routes…</span>
        <span className="sm:hidden">Search</span>
      </span>
      <kbd className="hidden rounded border border-navy/15 bg-surface px-1.5 py-0.5 font-sans text-[10px] font-bold text-navy-muted md:inline-block">
        ⌘K
      </kbd>
    </button>
  );
}
