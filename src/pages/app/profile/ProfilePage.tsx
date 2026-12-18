import { Shield, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ORG_ROLES } from '@/config/permissions';
import { useAppUIStore } from '@/stores/appUI.store';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { OrganizationRole } from '@/types/workspace.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { UserProfileForm } from '@/components/settings/profile/UserProfileForm';

export default function ProfilePage(): JSX.Element {
  const user = useAuthStore((s) => s.user);
  const updateProfilePreferences = useAuthStore((s) => s.updateProfilePreferences);
  const setSimulatedRole = useAuthStore((s) => s.setSimulatedRole);
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const userPreference = useSettingsStore((s) => s.userPreference);
  const updatePersonalPreference = useSettingsStore((s) => s.updatePersonalPreference);
  const setSidebarCollapsed = useAppUIStore((s) => s.setSidebarCollapsed);

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`Account · ${activeWorkspace.organizationName}`}
        title="My Profile & Display Preferences"
        description="Manage non-sensitive display settings, personal console language, and demo role previews. Self-escalation of production privileges is disabled."
        badgeLabel={user.role}
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/profile/security"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Account Security
            </Link>
            <Link
              to="/app/profile/sessions"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Active Sessions
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <UserProfileForm
          key={`${user.workEmail}-${user.fullName}`}
          user={user}
          personalPref={userPreference}
          onSaveProfile={(patch) => {
            updateProfilePreferences({
              fullName: patch.fullName,
              preferredLanguage: patch.preferredLanguage,
              compactDensity: patch.compactDensity,
              desktopAlerts: patch.desktopAlerts,
            });
            updatePersonalPreference({
              jobTitle: patch.jobTitle,
              timeZone: patch.timeZone,
              dateFormat: patch.dateFormat,
              reducedMotionOverride: patch.reducedMotionOverride,
              preferredLanguage: patch.preferredLanguage,
            });
            setSidebarCollapsed(userPreference.sidebarCollapsed);
          }}
        />

        <div className="fv-card space-y-4 bg-frost/60 p-6">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-navy">
              Simulated Role Switcher
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-navy-muted">
            Evaluate organization-level navigation and permission guards. Users cannot alter real
            privileged role assignments from their profile once connected to backend IAM.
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
            <strong className="block text-navy">Security Scope Notice</strong>
            Self-service profile updates never grant elevated organization roles. Platform Super
            Admin remains completely separated outside tenant navigation.
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
