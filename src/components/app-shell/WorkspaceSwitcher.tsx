import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Plus, Search, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { cn } from '@/lib/utils';

interface WorkspaceSwitcherProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

export function WorkspaceSwitcher({ collapsed, onNavigate }: WorkspaceSwitcherProps): JSX.Element {
  const navigate = useNavigate();
  const [open, setOpen] = useState<boolean>(false);
  const [query, setQuery] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);
  const role = useAuthStore((s) => s.user.role);
  const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const filteredWorkspaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter(
      (ws) =>
        ws.organizationName.toLowerCase().includes(q) || ws.workspaceName.toLowerCase().includes(q),
    );
  }, [workspaces, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Switch workspace (current: ${activeWorkspace.organizationName})`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-2xl border border-frost/15 bg-surface/10 p-2.5 text-left transition-colors hover:bg-surface/15',
          collapsed && 'justify-center p-2',
        )}
      >
        <span
          aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-coral text-xs font-extrabold text-navy"
        >
          {activeWorkspace.initials}
        </span>

        {!collapsed ? (
          <>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-xs font-bold text-frost">
                {activeWorkspace.organizationName}
              </strong>
              <span className="block truncate text-[11px] text-powder">
                {activeWorkspace.workspaceName}
              </span>
              <span className="mt-0.5 block truncate text-[10px] font-semibold text-frost/70">
                {role} · {activeWorkspace.plan}
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-powder" aria-hidden="true" />
          </>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Workspace switcher"
          className={cn(
            'absolute z-50 mt-2 w-[280px] rounded-2xl border border-navy/15 bg-surface p-2.5 text-navy shadow-2xl',
            collapsed ? 'left-full top-0 ml-2 mt-0' : 'left-0',
          )}
        >
          <div className="relative mb-2">
            <label htmlFor="workspace-search" className="sr-only">
              Search workspaces
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
              aria-hidden="true"
            />
            <input
              id="workspace-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workspaces…"
              className="w-full rounded-lg border border-navy/15 bg-frost py-1.5 pl-8 pr-2.5 text-xs text-navy"
            />
          </div>

          <div
            role="listbox"
            aria-label="Available workspaces"
            className="max-h-48 space-y-1 overflow-y-auto"
          >
            {filteredWorkspaces.map((ws) => {
              const isCurrent = ws.id === activeWorkspace.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  role="option"
                  aria-selected={isCurrent}
                  onClick={() => {
                    setActiveWorkspace(ws.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                    isCurrent ? 'bg-powder-soft/75' : 'hover:bg-frost',
                  )}
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy text-[10px] font-bold text-frost">
                    {ws.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-navy">
                      {ws.organizationName}
                    </span>
                    <span className="block truncate text-[11px] text-navy-muted">
                      {ws.workspaceName} · {ws.plan}
                    </span>
                  </span>
                  {isCurrent ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-navy" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-2 space-y-1 border-t border-navy/10 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
                resetOnboarding();
                navigate('/onboarding/company');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-navy hover:bg-frost"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create workspace</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
                navigate('/app/settings');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-navy hover:bg-frost"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Workspace settings</span>
            </button>
          </div>

          <p className="mt-2 rounded-lg bg-frost px-2 py-1.5 text-[10px] text-navy-muted">
            Simulated workspace switching only; not real backend tenant isolation.
          </p>
        </div>
      ) : null}
    </div>
  );
}
