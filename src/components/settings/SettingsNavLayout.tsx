import { useState, type ReactNode } from 'react';
import {
  Bell,
  Building2,
  ChevronDown,
  Database,
  Globe,
  Mic,
  Shield,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';

const SETTINGS_LINKS = [
  { label: 'Settings Overview', to: '/app/settings', icon: Sliders, end: true },
  { label: 'Organization Profile', to: '/app/settings/organization', icon: Building2 },
  { label: 'Workspace Preferences', to: '/app/settings/workspace', icon: Globe },
  { label: 'Voice AI Defaults', to: '/app/settings/voice-ai', icon: Mic },
  { label: 'Approval Policies', to: '/app/settings/approval-policies', icon: ShieldCheck },
  { label: 'Security Center', to: '/app/settings/security', icon: Shield },
  { label: 'Data Governance', to: '/app/settings/data-governance', icon: Database },
  { label: 'Notification Preferences', to: '/app/settings/notifications', icon: Bell },
  { label: 'Regional & UI Preferences', to: '/app/settings/preferences', icon: Sliders },
] as const;

export function SettingsNavLayout({ children }: { children: ReactNode }): JSX.Element {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
      <div className="lg:sticky lg:top-20 lg:self-start">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className="fv-card flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-navy lg:hidden"
        >
          <span>Settings Navigation Menu</span>
          <ChevronDown
            className={cn('h-4 w-4 transition-transform', mobileOpen && 'rotate-180')}
            aria-hidden="true"
          />
        </button>

        <nav
          aria-label="Organization settings sections"
          className={cn(
            'fv-card mt-2 space-y-1 p-2.5 text-xs lg:mt-0 lg:block',
            mobileOpen ? 'block' : 'hidden lg:block',
          )}
        >
          {SETTINGS_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={'end' in item ? item.end : false}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-xl px-3 py-2 font-semibold transition-colors',
                    isActive
                      ? 'bg-powder-soft text-navy'
                      : 'text-navy-muted hover:bg-frost hover:text-navy',
                  )
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
