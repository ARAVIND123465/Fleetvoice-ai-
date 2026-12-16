import { Link } from 'react-router-dom';
import { APP_NAV_GROUPS } from '@/config/appNavigation';
import { useAppUIStore } from '@/stores/appUI.store';
import { cn } from '@/lib/utils';
import { SidebarGroup } from './SidebarGroup';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

export function AppSidebar(): JSX.Element {
  const collapsed = useAppUIStore((s) => s.sidebarCollapsed);
  const expandedGroups = useAppUIStore((s) => s.expandedGroups);
  const toggleGroupExpanded = useAppUIStore((s) => s.toggleGroupExpanded);

  return (
    <aside
      aria-label="Application sidebar"
      className={cn(
        'dark-surface hidden shrink-0 flex-col border-r border-navy bg-navy text-frost transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[76px]' : 'w-[272px]',
      )}
    >
      <div className="flex h-16 shrink-0 items-center border-b border-frost/10 px-4">
        <Link
          to="/app/dashboard"
          className={cn(
            'inline-flex items-center gap-2.5 font-extrabold tracking-tight text-frost',
            collapsed && 'mx-auto',
          )}
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-coral text-sm font-extrabold text-navy"
          >
            F
          </span>
          {!collapsed ? <span className="text-base">FleetVoice AI</span> : null}
        </Link>
      </div>

      <div className="shrink-0 p-3">
        <WorkspaceSwitcher collapsed={collapsed} />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-3 pb-6">
        {APP_NAV_GROUPS.map((group) => (
          <SidebarGroup
            key={group.id}
            group={group}
            collapsed={collapsed}
            expanded={expandedGroups.includes(group.id)}
            onToggle={() => toggleGroupExpanded(group.id)}
          />
        ))}
      </div>
    </aside>
  );
}
