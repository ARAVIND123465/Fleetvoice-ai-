import {
  Activity,
  AlertTriangle,
  Bot,
  Building2,
  CreditCard,
  Flag,
  Gauge,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Plug,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { canPlatformRoleAccessRoute } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

interface NavGroup {
  label: string;
  items: ReadonlyArray<{
    label: string;
    to: string;
    icon: typeof LayoutDashboard;
  }>;
}

const PLATFORM_NAV_GROUPS: ReadonlyArray<NavGroup> = [
  {
    label: 'Overview',
    items: [
      { label: 'Platform Dashboard', to: '/superadmin/dashboard', icon: LayoutDashboard },
      { label: 'System Health', to: '/superadmin/system-health', icon: Activity },
      { label: 'Platform Incidents', to: '/superadmin/incidents', icon: AlertTriangle },
    ],
  },
  {
    label: 'Tenants & Access',
    items: [
      { label: 'Organizations', to: '/superadmin/organizations', icon: Building2 },
      { label: 'Platform Users', to: '/superadmin/users', icon: Users },
      { label: 'Support Desk', to: '/superadmin/support', icon: LifeBuoy },
    ],
  },
  {
    label: 'Revenue & Plans',
    items: [
      { label: 'Subscriptions', to: '/superadmin/subscriptions', icon: CreditCard },
      { label: 'Plans & Versioning', to: '/superadmin/plans', icon: Layers },
      { label: 'Platform Billing', to: '/superadmin/billing', icon: CreditCard },
      { label: 'Usage Telemetry', to: '/superadmin/usage', icon: Gauge },
    ],
  },
  {
    label: 'Platform Operations',
    items: [
      { label: 'Voice AI Ops', to: '/superadmin/voice-ai', icon: Bot },
      { label: 'Workflow Engines', to: '/superadmin/workflows', icon: Workflow },
      { label: 'Integrations Health', to: '/superadmin/integrations', icon: Plug },
      { label: 'AI Models', to: '/superadmin/models', icon: Sparkles },
    ],
  },
  {
    label: 'Governance & System',
    items: [
      { label: 'Feature Flags', to: '/superadmin/feature-flags', icon: Flag },
      { label: 'Announcements', to: '/superadmin/announcements', icon: Megaphone },
      { label: 'Platform Audit Logs', to: '/superadmin/audit-logs', icon: ScrollText },
      { label: 'Platform Security', to: '/superadmin/security', icon: ShieldCheck },
      { label: 'Platform Settings', to: '/superadmin/settings', icon: Settings },
    ],
  },
];

function SidebarNavContent({ onCloseMobile }: { onCloseMobile?: () => void }): JSX.Element {
  const role = useSuperAdminStore((s) => s.platformSession.role);

  return (
    <div className="flex h-full flex-col bg-navy text-frost">
      <div className="flex items-center justify-between border-b border-frost/10 px-4 py-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.09em] text-coral">
            INTERNAL PLATFORM PORTAL
          </span>
          <strong className="mt-1.5 block font-display text-lg font-semibold text-frost">
            FleetVoice Control
          </strong>
          <span className="text-[11px] text-powder">Simulated Operator Console</span>
        </div>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close platform menu"
            className="rounded-lg p-1.5 text-powder hover:bg-surface/10 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Platform Super Admin navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {PLATFORM_NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-powder/75">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const permitted = canPlatformRoleAccessRoute(role, item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `flex min-h-[36px] items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-powder font-semibold text-navy'
                          : permitted
                            ? 'text-frost/80 hover:bg-surface/10 hover:text-frost'
                            : 'text-frost/40 hover:bg-surface/5'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {!permitted ? (
                      <span className="text-[9px] uppercase tracking-wider text-coral">Lock</span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}

export function SuperAdminSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}): JSX.Element {
  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-frost/10 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarNavContent />
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="w-72 max-w-[85vw] shrink-0 shadow-2xl">
            <SidebarNavContent onCloseMobile={onCloseMobile} />
          </div>
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            onClick={onCloseMobile}
            className="flex-1 bg-navy/60"
          />
        </div>
      ) : null}
    </>
  );
}
