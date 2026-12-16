import { Link } from 'react-router-dom';
import { APP_NAV_GROUPS } from '@/config/appNavigation';
import { useAppUIStore } from '@/stores/appUI.store';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { SidebarGroup } from './SidebarGroup';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

export function MobileSidebar(): JSX.Element {
  const open = useAppUIStore((s) => s.mobileSidebarOpen);
  const setOpen = useAppUIStore((s) => s.setMobileSidebarOpen);
  const expandedGroups = useAppUIStore((s) => s.expandedGroups);
  const toggleGroupExpanded = useAppUIStore((s) => s.toggleGroupExpanded);

  const closeDrawer = (): void => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        aria-describedby="mobile-app-nav-desc"
        className="dark-surface left-0 right-auto flex flex-col border-l-0 border-r border-frost/10 bg-navy p-4 text-frost"
      >
        <SheetTitle className="mt-1 flex items-center gap-2 text-frost">
          <Link
            to="/app/dashboard"
            onClick={closeDrawer}
            className="inline-flex items-center gap-2"
          >
            <span
              aria-hidden="true"
              className="grid h-7 w-7 place-items-center rounded-lg bg-coral text-xs font-extrabold text-navy"
            >
              F
            </span>
            <span>FleetVoice AI</span>
          </Link>
        </SheetTitle>
        <SheetDescription id="mobile-app-nav-desc" className="mt-1 text-xs text-powder">
          Workspace navigation
        </SheetDescription>

        <div className="mt-4 shrink-0">
          <WorkspaceSwitcher collapsed={false} onNavigate={closeDrawer} />
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
          {APP_NAV_GROUPS.map((group) => (
            <SidebarGroup
              key={group.id}
              group={group}
              collapsed={false}
              expanded={expandedGroups.includes(group.id)}
              onToggle={() => toggleGroupExpanded(group.id)}
              onNavigate={closeDrawer}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
