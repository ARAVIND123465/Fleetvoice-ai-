import { HelpCircle, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppUIStore } from '@/stores/appUI.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Breadcrumbs } from './Breadcrumbs';
import { GlobalSearch } from './GlobalSearch';
import { NotificationCenter } from './NotificationCenter';
import { UserProfileMenu } from './UserProfileMenu';

export function AppTopbar(): JSX.Element {
  const sidebarCollapsed = useAppUIStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useAppUIStore((s) => s.toggleSidebarCollapsed);
  const setMobileSidebarOpen = useAppUIStore((s) => s.setMobileSidebarOpen);
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-navy/10 bg-surface/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open workspace navigation drawer"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-navy/15 bg-surface text-navy lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={sidebarCollapsed}
          className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl border border-navy/15 bg-surface text-navy transition-colors hover:bg-frost lg:grid"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <Breadcrumbs />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <GlobalSearch />

        <StatusBadge tone="powder" className="hidden md:inline-flex">
          {activeWorkspace.status}
        </StatusBadge>

        <NotificationCenter />

        <Link
          to="/demo"
          aria-label="Help and Support"
          title="Help and Support"
          className="hidden h-10 w-10 items-center justify-center rounded-xl border border-navy/15 bg-surface text-navy transition-colors hover:bg-frost sm:inline-flex"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
        </Link>

        <UserProfileMenu />
      </div>
    </header>
  );
}
