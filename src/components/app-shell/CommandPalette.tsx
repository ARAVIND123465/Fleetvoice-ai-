import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Clock, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { APP_NAV_GROUPS } from '@/config/appNavigation';
import { canRoleAccessRoute } from '@/config/permissions';
import { MOCK_SEARCH_ENTITIES, type SearchResultCategory } from '@/data/search.mock';
import { usePermissions } from '@/hooks/usePermissions';
import { useAppUIStore } from '@/stores/appUI.store';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

interface PaletteItem {
  id: string;
  category: SearchResultCategory;
  title: string;
  subtitle: string;
  to: string;
}

function HighlightedText({ text, query }: { text: string; query: string }): JSX.Element {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <mark className="rounded bg-coral-soft px-0.5 text-navy">{match}</mark>
      {after}
    </>
  );
}

export function CommandPalette(): JSX.Element {
  const navigate = useNavigate();
  const open = useAppUIStore((s) => s.commandPaletteOpen);
  const setOpen = useAppUIStore((s) => s.setCommandPaletteOpen);
  const recentSearches = useAppUIStore((s) => s.recentSearches);
  const addRecentSearch = useAppUIStore((s) => s.addRecentSearch);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const role = useAuthStore((s) => s.user.role);
  const { canAccessResource } = usePermissions();

  const [query, setQuery] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = APP_NAV_GROUPS.flatMap((group) =>
      group.items
        .filter((item) => canRoleAccessRoute(role, item.to))
        .map((item) => ({
          id: `nav-${item.id}`,
          category: 'Navigation',
          title: item.label,
          subtitle: item.description,
          to: item.to,
        })),
    );

    const entityItems: PaletteItem[] = MOCK_SEARCH_ENTITIES.filter((entity) => {
      if (entity.workspaceId !== 'all' && entity.workspaceId !== activeWorkspaceId) return false;
      if (!canRoleAccessRoute(role, entity.to)) return false;
      if (
        entity.category === 'Vehicles' ||
        entity.category === 'Shipments' ||
        entity.category === 'Incidents'
      ) {
        const text = `${entity.title} ${entity.subtitle}`;
        const inferredRegion = /salem|chennai|hosur|coimbatore|tamil|tn-/i.test(text)
          ? 'Tamil Nadu'
          : /bengaluru|mysuru|ka-/i.test(text)
            ? 'Karnataka & South'
            : /pune|nashik|hyderabad|deccan|mh-/i.test(text)
              ? 'Telangana & Deccan'
              : undefined;
        if (
          inferredRegion &&
          !canAccessResource({ region: inferredRegion, resourceId: entity.id })
        ) {
          return false;
        }
      }
      return true;
    }).map((entity) => ({
      id: entity.id,
      category: entity.category,
      title: entity.title,
      subtitle: entity.subtitle,
      to: entity.to,
    }));

    return [...navItems, ...entityItems];
  }, [activeWorkspaceId, role, canAccessResource]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [allItems, query]);

  const grouped = useMemo(() => {
    const map = new Map<SearchResultCategory, PaletteItem[]>();
    filtered.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item: PaletteItem): void => {
    if (query.trim()) {
      addRecentSearch(query.trim());
    } else {
      addRecentSearch(item.title);
    }
    setOpen(false);
    navigate(item.to);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (filtered.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filtered[activeIndex];
      if (target) handleSelect(target);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        aria-describedby="command-palette-desc"
        className="max-w-[600px] overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Global Command Palette</DialogTitle>
        <DialogDescription id="command-palette-desc" className="sr-only">
          Search simulated navigation modules, vehicles, drivers, shipments, incidents, voice
          agents, and settings.
        </DialogDescription>

        <div className="flex items-center gap-2.5 border-b border-navy/10 px-4 py-3 pr-14">
          <Search className="h-4 w-4 shrink-0 text-navy-muted" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search modules, vehicles, drivers, shipments, incidents…"
            aria-label="Global search query"
            className="w-full bg-transparent text-sm text-navy outline-none placeholder:text-navy-muted"
          />
        </div>

        {!query.trim() && recentSearches.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-navy/10 bg-frost/60 px-4 py-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-navy-muted">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Recent:
            </span>
            {recentSearches.map((recent) => (
              <button
                key={recent}
                type="button"
                onClick={() => setQuery(recent)}
                className="rounded-full border border-navy/15 bg-surface px-2.5 py-0.5 text-xs font-medium text-navy hover:bg-powder-soft"
              >
                {recent}
              </button>
            ))}
          </div>
        ) : null}

        <div
          className="max-h-[360px] overflow-y-auto p-2"
          role="listbox"
          aria-label="Search results"
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-navy-muted">
              No simulated records or modules match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            grouped.map(([category, items]) => (
              <div key={category} className="mb-3 last:mb-0">
                <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.09em] text-navy-muted">
                  {category}
                </div>
                {items.map((item) => {
                  const flatIdx = filtered.indexOf(item);
                  const isActive = flatIdx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() => handleSelect(item)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors',
                        isActive ? 'bg-powder-soft/75 text-navy' : 'hover:bg-frost',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-navy">
                          <HighlightedText text={item.title} query={query} />
                        </div>
                        <div className="truncate text-xs text-navy-muted">
                          <HighlightedText text={item.subtitle} query={query} />
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-navy-muted">
                        {item.to}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-navy/10 bg-frost/70 px-4 py-2 text-[11px] text-navy-muted">
          <span>Use ↑ ↓ to navigate, Enter to open, Esc to close</span>
          <span>Simulated workspace search</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
