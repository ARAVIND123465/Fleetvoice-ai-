import { useState, type FormEvent } from 'react';
import { Check, UserCheck } from 'lucide-react';
import { ORG_ROLES } from '@/config/permissions';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { OrganizationRole } from '@/types/workspace.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';

const LANGUAGES: ReadonlyArray<VoiceLanguage> = ['English', 'Tamil', 'Hindi', 'Kannada'];

export default function ProfilePage(): JSX.Element {
  const user = useAuthStore((s) => s.user);
  const updateProfilePreferences = useAuthStore((s) => s.updateProfilePreferences);
  const setSimulatedRole = useAuthStore((s) => s.setSimulatedRole);
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  const [fullName, setFullName] = useState(user.fullName);
  const [preferredLanguage, setPreferredLanguage] = useState<VoiceLanguage>(user.preferredLanguage);
  const [compactDensity, setCompactDensity] = useState(user.compactDensity);
  const [desktopAlerts, setDesktopAlerts] = useState(user.desktopAlerts);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    updateProfilePreferences({
      fullName: fullName.trim() || user.fullName,
      preferredLanguage,
      compactDensity,
      desktopAlerts,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow={`Account · ${activeWorkspace.organizationName}`}
        title="My Profile & Display Preferences"
        description="Manage non-sensitive frontend display preferences for this simulated workspace session. Account credentials and password updates are disabled in frontend preview mode."
        badgeLabel="Simulated Profile"
        badgeTone="powder"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <form onSubmit={handleSave} className="fv-card space-y-5">
          <div className="flex items-center gap-3 border-b border-navy/10 pb-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy font-display text-lg font-semibold text-frost">
              {user.initials}
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-navy">{user.fullName}</h2>
              <p className="text-xs text-navy-muted">{user.workEmail}</p>
            </div>
            <StatusBadge tone="coral" className="ml-auto">
              {user.role}
            </StatusBadge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
              >
                Display Name
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-navy/15 bg-frost/60 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
              />
            </div>

            <div>
              <label
                htmlFor="profile-language"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
              >
                Preferred Console Language
              </label>
              <select
                id="profile-language"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as VoiceLanguage)}
                className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-navy/15 bg-frost/60 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-navy/10 bg-frost/60 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span>
                <span className="block text-sm font-semibold text-navy">Compact Table Density</span>
                <span className="block text-xs text-navy-muted">
                  Show tighter row spacing inside dispatch and incident queues.
                </span>
              </span>
              <input
                type="checkbox"
                checked={compactDensity}
                onChange={(e) => setCompactDensity(e.target.checked)}
                className="h-4 w-4 accent-coral"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-navy/10 pt-3">
              <span>
                <span className="block text-sm font-semibold text-navy">
                  In-App Breakdown Alert Badges
                </span>
                <span className="block text-xs text-navy-muted">
                  Highlight priority exceptions in the topbar notification bell.
                </span>
              </span>
              <input
                type="checkbox"
                checked={desktopAlerts}
                onChange={(e) => setDesktopAlerts(e.target.checked)}
                className="h-4 w-4 accent-coral"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-primary text-xs">
              Save Display Preferences
            </button>
            {savedNotice ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-success"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Display preferences updated
              </span>
            ) : null}
          </div>
        </form>

        <div className="fv-card space-y-4 bg-frost/60">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-navy">
              Simulated Role Switcher
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-navy-muted">
            Evaluate organization-level navigation visibility across roles. Frontend permissions are
            presentation controls only and never replace backend authorization.
          </p>

          <div>
            <label
              htmlFor="profile-role-switcher"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Active Organization Role
            </label>
            <select
              id="profile-role-switcher"
              value={user.role}
              onChange={(e) => setSimulatedRole(e.target.value as OrganizationRole)}
              className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-navy/15 bg-surface px-3 text-sm font-semibold text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            >
              {ORG_ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-navy/10 bg-surface p-3.5 text-xs text-navy-muted">
            <strong className="block text-navy">Security Scope</strong>
            Work email and workspace role cannot be modified by end users once connected to backend
            IAM. Platform Super Admin routes remain isolated from tenant workspaces.
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
