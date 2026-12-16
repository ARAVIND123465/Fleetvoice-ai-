import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, HelpCircle, LogOut, Settings, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ORG_ROLES } from '@/config/permissions';
import { useAuthStore } from '@/stores/auth.store';
import type { OrganizationRole } from '@/types/workspace.types';

export function UserProfileMenu(): JSX.Element {
  const navigate = useNavigate();
  const [open, setOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const user = useAuthStore((s) => s.user);
  const setSimulatedRole = useAuthStore((s) => s.setSimulatedRole);
  const signOutSimulated = useAuthStore((s) => s.signOutSimulated);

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

  const handleSignOut = (): void => {
    setOpen(false);
    signOutSimulated();
    navigate('/login');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`User profile menu for ${user.fullName}`}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-navy/15 bg-surface px-2 py-1 text-left transition-colors hover:bg-frost"
      >
        <span
          aria-hidden="true"
          className="grid h-7 w-7 place-items-center rounded-lg bg-navy text-[11px] font-extrabold text-frost"
        >
          {user.initials}
        </span>
        <span className="hidden text-xs font-semibold text-navy md:inline">{user.fullName}</span>
        <ChevronDown className="h-3.5 w-3.5 text-navy-muted" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="User profile menu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[270px] rounded-2xl border border-navy/15 bg-surface p-2.5 text-navy shadow-2xl"
        >
          <div className="border-b border-navy/10 px-2.5 pb-2.5">
            <strong className="block text-sm font-bold text-navy">{user.fullName}</strong>
            <span className="block truncate text-xs text-navy-muted">{user.workEmail}</span>
            <span className="mt-1 inline-block rounded-full bg-powder-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
              {user.role}
            </span>
          </div>

          <div className="border-b border-navy/10 px-2.5 py-2.5">
            <label
              htmlFor="profile-role-switch"
              className="block text-[11px] font-bold text-navy-muted"
            >
              Simulated Role Preview
            </label>
            <select
              id="profile-role-switch"
              value={user.role}
              onChange={(e) => setSimulatedRole(e.target.value as OrganizationRole)}
              className="mt-1 w-full rounded-lg border border-navy/15 bg-frost px-2 py-1.5 text-xs font-medium text-navy"
            >
              {ORG_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-1.5 space-y-0.5">
            <Link
              to="/app/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-navy hover:bg-frost"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>My Profile</span>
            </Link>
            <Link
              to="/app/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-navy hover:bg-frost"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Workspace Settings</span>
            </Link>
            <Link
              to="/app/notifications"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-navy hover:bg-frost"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notification Preferences</span>
            </Link>
            <Link
              to="/demo"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-navy hover:bg-frost"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Help and Support</span>
            </Link>
          </div>

          <div className="mt-1.5 border-t border-navy/10 pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-coral-deep hover:bg-coral-soft/50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
