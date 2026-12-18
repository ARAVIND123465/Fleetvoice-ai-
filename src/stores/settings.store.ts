import { create } from 'zustand';
import {
  INITIAL_MFA_PREVIEWS,
  INITIAL_NOTIFICATION_PREFS,
  INITIAL_PASSWORD_POLICIES,
  INITIAL_RETENTION_POLICIES,
  INITIAL_SECURITY_POLICIES,
  INITIAL_SESSIONS,
  INITIAL_SSO_CONFIGS,
} from '@/data/administration.mock';
import {
  evaluateNotificationPreferenceUpdate,
  validateSSOPlaceholderConfig,
} from '@/services/mockSecurity.service';
import type {
  DataRetentionPolicy,
  MFAConfigPreview,
  MFAMethodKind,
  NotificationChannelKey,
  NotificationPreference,
  PasswordPolicyConfig,
  SecurityPolicy,
  SessionPreview,
  SSOConfiguration,
  UserPreference,
} from '@/types/settings.types';
import { useOrganizationStore } from './organization.store';

function cloneSecurityPolicies(): SecurityPolicy[] {
  return INITIAL_SECURITY_POLICIES.map((p) => ({ ...p }));
}

function clonePasswordPolicies(): PasswordPolicyConfig[] {
  return INITIAL_PASSWORD_POLICIES.map((p) => ({ ...p }));
}

function cloneMFA(): MFAConfigPreview[] {
  return INITIAL_MFA_PREVIEWS.map((m) => ({
    ...m,
    enrolledMethods: [...m.enrolledMethods],
  }));
}

function cloneSessions(): SessionPreview[] {
  return INITIAL_SESSIONS.map((s) => ({ ...s }));
}

function cloneSSO(): SSOConfiguration[] {
  return INITIAL_SSO_CONFIGS.map((s) => ({ ...s }));
}

function cloneRetention(): DataRetentionPolicy[] {
  return INITIAL_RETENTION_POLICIES.map((r) => ({ ...r }));
}

function cloneNotificationPrefs(): NotificationPreference[] {
  return INITIAL_NOTIFICATION_PREFS.map((n) => ({ ...n }));
}

export interface SettingsStoreState {
  securityPolicies: SecurityPolicy[];
  passwordPolicies: PasswordPolicyConfig[];
  mfaPreviews: MFAConfigPreview[];
  sessions: SessionPreview[];
  ssoConfigs: SSOConfiguration[];
  retentionPolicies: DataRetentionPolicy[];
  notificationPreferences: NotificationPreference[];
  userPreference: UserPreference;

  updatePasswordPolicy: (
    workspaceId: string,
    patch: Partial<PasswordPolicyConfig>,
    actorName: string,
  ) => void;

  toggleMFAMethodPreview: (workspaceId: string, method: MFAMethodKind, actorName: string) => void;
  setMFAEnforcement: (
    workspaceId: string,
    enforcement: MFAConfigPreview['organizationEnforcement'],
    actorName: string,
  ) => void;

  revokeSimulatedSession: (sessionId: string, actorName: string) => void;
  revokeOtherSimulatedSessions: (workspaceId: string, actorName: string) => void;

  updateSSOConfig: (
    ssoId: string,
    patch: Partial<SSOConfiguration>,
    actorName: string,
  ) => { ok: boolean; error?: string };

  updateRetentionPolicy: (
    policyId: string,
    patch: Partial<DataRetentionPolicy>,
    actorName: string,
  ) => void;

  updateNotificationChannel: (
    prefId: string,
    channel: NotificationChannelKey,
    nextVal: boolean,
    actorName: string,
  ) => { ok: boolean; error?: string };

  updatePersonalPreference: (patch: Partial<UserPreference>) => void;
  resetSettingsStore: () => void;
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  securityPolicies: cloneSecurityPolicies(),
  passwordPolicies: clonePasswordPolicies(),
  mfaPreviews: cloneMFA(),
  sessions: cloneSessions(),
  ssoConfigs: cloneSSO(),
  retentionPolicies: cloneRetention(),
  notificationPreferences: cloneNotificationPrefs(),
  userPreference: {
    memberId: 'MEM-101',
    jobTitle: 'VP Logistics Operations',
    departmentName: 'Administration',
    preferredLanguage: 'English',
    timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
    dateFormat: 'DD/MM/YYYY',
    reducedMotionOverride: false,
    sidebarCollapsed: false,
  },

  updatePasswordPolicy: (workspaceId, patch, actorName) => {
    set((state) => ({
      passwordPolicies: state.passwordPolicies.map((p) =>
        p.workspaceId === workspaceId ? { ...p, ...patch } : p,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: 'Password Policy Preferences',
      previousValueSummary: 'Previous length/screening defaults',
      updatedValueSummary: `MinLength: ${patch.minLength ?? 'preserved'} · Updated preference (Simulated)`,
    });
  },

  toggleMFAMethodPreview: (workspaceId, method, actorName) => {
    const existing = get().mfaPreviews.find((m) => m.workspaceId === workspaceId);
    if (!existing) return;
    const has = existing.enrolledMethods.includes(method);
    const nextMethods = has
      ? existing.enrolledMethods.filter((m) => m !== method)
      : [...existing.enrolledMethods, method];

    set((state) => ({
      mfaPreviews: state.mfaPreviews.map((m) =>
        m.workspaceId === workspaceId
          ? {
              ...m,
              enrolledMethods: nextMethods,
              verificationStatusLabel:
                nextMethods.length > 0
                  ? 'Simulated Enrollment Verified (No Secret Stored)'
                  : 'No MFA Methods Enrolled (Preview)',
            }
          : m,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: `MFA Method · ${method}`,
      previousValueSummary: has ? 'Enrolled (Simulated)' : 'Not enrolled',
      updatedValueSummary: has ? 'Removed (Simulated)' : 'Enrolled (Simulated)',
    });
  },

  setMFAEnforcement: (workspaceId, enforcement, actorName) => {
    set((state) => ({
      mfaPreviews: state.mfaPreviews.map((m) =>
        m.workspaceId === workspaceId ? { ...m, organizationEnforcement: enforcement } : m,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: 'Organization MFA Enforcement Preference',
      previousValueSummary: 'Previous MFA rule',
      updatedValueSummary: enforcement,
    });
  },

  revokeSimulatedSession: (sessionId, actorName) => {
    const sess = get().sessions.find((s) => s.id === sessionId);
    if (!sess || sess.status === 'Current Demo Session') return;

    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, status: 'Revoked (Simulated)' } : s,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: sess.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: `Session ${sess.id} (${sess.deviceName})`,
      previousValueSummary: 'Active Demo Session',
      updatedValueSummary: 'Simulated Session Revoked',
    });
  },

  revokeOtherSimulatedSessions: (workspaceId, actorName) => {
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.workspaceId === workspaceId && s.status === 'Active Demo Session'
          ? { ...s, status: 'Revoked (Simulated)' }
          : s,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: 'Other Demonstration Sessions',
      previousValueSummary: 'Multiple active sessions',
      updatedValueSummary: 'Simulated sign-out from other devices',
    });
  },

  updateSSOConfig: (ssoId, patch, actorName) => {
    const existing = get().ssoConfigs.find((s) => s.id === ssoId);
    if (!existing) return { ok: false, error: 'SSO entry not found.' };

    if (patch.organizationDomainPlaceholder !== undefined) {
      const check = validateSSOPlaceholderConfig({
        organizationDomainPlaceholder: patch.organizationDomainPlaceholder,
      });
      if (!check.valid) return { ok: false, error: check.error };
    }

    set((state) => ({
      ssoConfigs: state.ssoConfigs.map((s) => (s.id === ssoId ? { ...s, ...patch } : s)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: existing.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: `SSO Preview · ${existing.provider}`,
      previousValueSummary: existing.status,
      updatedValueSummary: patch.status ?? existing.status,
    });

    return { ok: true };
  },

  updateRetentionPolicy: (policyId, patch, actorName) => {
    const existing = get().retentionPolicies.find((r) => r.id === policyId);
    if (!existing) return;

    set((state) => ({
      retentionPolicies: state.retentionPolicies.map((r) =>
        r.id === policyId ? { ...r, ...patch } : r,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: existing.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'security.preference_changed',
      targetEntity: `Data Governance · ${existing.label}`,
      previousValueSummary: `${existing.retentionDaysPreview}d retention`,
      updatedValueSummary: `${patch.retentionDaysPreview ?? existing.retentionDaysPreview}d retention (Preference Only)`,
    });
  },

  updateNotificationChannel: (prefId, channel, nextVal, actorName) => {
    const pref = get().notificationPreferences.find((p) => p.id === prefId);
    if (!pref) return { ok: false, error: 'Preference not found.' };

    const check = evaluateNotificationPreferenceUpdate({
      topic: pref.topic,
      isMandatoryCritical: pref.isMandatoryCritical,
      channel,
      nextValue: nextVal,
    });
    if (!check.allowed) {
      return { ok: false, error: check.reason };
    }

    set((state) => ({
      notificationPreferences: state.notificationPreferences.map((p) =>
        p.id === prefId ? { ...p, [channel]: nextVal } : p,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: pref.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'organization.settings_changed',
      targetEntity: `Notification Preference · ${pref.topic}`,
      previousValueSummary: `${channel}: ${pref[channel]}`,
      updatedValueSummary: `${channel}: ${nextVal}`,
    });

    return { ok: true };
  },

  updatePersonalPreference: (patch) =>
    set((state) => ({
      userPreference: { ...state.userPreference, ...patch },
    })),

  resetSettingsStore: () =>
    set({
      securityPolicies: cloneSecurityPolicies(),
      passwordPolicies: clonePasswordPolicies(),
      mfaPreviews: cloneMFA(),
      sessions: cloneSessions(),
      ssoConfigs: cloneSSO(),
      retentionPolicies: cloneRetention(),
      notificationPreferences: cloneNotificationPrefs(),
      userPreference: {
        memberId: 'MEM-101',
        jobTitle: 'VP Logistics Operations',
        departmentName: 'Administration',
        preferredLanguage: 'English',
        timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
        dateFormat: 'DD/MM/YYYY',
        reducedMotionOverride: false,
        sidebarCollapsed: false,
      },
    }),
}));
