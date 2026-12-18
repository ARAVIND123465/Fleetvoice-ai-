import { create } from 'zustand';
import {
  INITIAL_AI_MODELS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CONNECTOR_MONITORS,
  INITIAL_FEATURE_FLAGS,
  INITIAL_PLATFORM_AUDIT_EVENTS,
  INITIAL_PLATFORM_INCIDENTS,
  INITIAL_PLATFORM_INVOICES,
  INITIAL_PLATFORM_ORGS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PLATFORM_SUBSCRIPTIONS,
  INITIAL_PLATFORM_USERS,
  INITIAL_PLAN_VERSIONS,
  INITIAL_SERVICE_HEALTH,
  INITIAL_SUPPORT_TICKETS,
} from '@/data/superAdmin.mock';
import { DEMO_PLATFORM_OPERATORS } from '@/services/platformAuth.service';
import { useNotificationsStore } from '@/stores/notifications.store';
import type {
  AIModelConfig,
  FeatureFlag,
  PlatformAdminSession,
  PlatformAnnouncement,
  PlatformAuditEvent,
  PlatformConnectorMonitor,
  PlatformIncident,
  PlatformInvoiceSummary,
  PlatformOrganization,
  PlatformRole,
  PlatformServiceHealth,
  PlatformSettingsState,
  PlatformSubscriptionRecord,
  PlatformUser,
  PlanVersionConfig,
  SupportTicket,
} from '@/types/superAdmin.types';

/**
 * NOTE: Super Admin state is completely isolated from customer `useAuthStore`
 * and `useAuditStore`. Signing into `/app` NEVER elevates access into `/superadmin`.
 */
function buildAudit(
  actor: PlatformAdminSession,
  category: PlatformAuditEvent['category'],
  actionType: string,
  targetType: string,
  targetId: string,
  reason: string,
): PlatformAuditEvent {
  const evt: PlatformAuditEvent = {
    id: `PAUD-${Date.now().toString().slice(-5)}-${Math.floor(10 + Math.random() * 89)}`,
    actorName: actor.name,
    actorRole: actor.role,
    category,
    actionType,
    targetType,
    targetId,
    reason,
    outcome: 'Simulated',
    timestampLabel: 'Just now · Platform Sim',
  };
  Object.freeze(evt);
  return evt;
}

export interface SuperAdminStoreState {
  isPlatformAuthenticated: boolean;
  platformSession: PlatformAdminSession;
  organizations: PlatformOrganization[];
  users: PlatformUser[];
  subscriptions: PlatformSubscriptionRecord[];
  planVersions: PlanVersionConfig[];
  invoices: PlatformInvoiceSummary[];
  serviceHealth: PlatformServiceHealth[];
  incidents: PlatformIncident[];
  supportTickets: SupportTicket[];
  featureFlags: FeatureFlag[];
  announcements: PlatformAnnouncement[];
  aiModels: AIModelConfig[];
  connectorMonitors: PlatformConnectorMonitor[];
  platformAuditEvents: ReadonlyArray<PlatformAuditEvent>;
  platformSettings: PlatformSettingsState;

  signInPlatformAdmin: (role?: PlatformRole, email?: string) => void;
  switchPlatformRole: (role: PlatformRole) => void;
  signOutPlatformAdmin: () => void;

  suspendOrganization: (orgId: string, reason: string) => { ok: boolean; error?: string };
  reactivateOrganization: (orgId: string, note: string) => void;

  updatePlatformUserStatus: (
    userId: string,
    status: PlatformUser['accountStatus'],
    note: string,
  ) => void;

  updateSubscriptionPlanOrStatus: (
    subId: string,
    patch: Partial<Pick<PlatformSubscriptionRecord, 'planName' | 'status' | 'billingCycle'>>,
    reason: string,
  ) => void;

  createPlanVersion: (plan: Omit<PlanVersionConfig, 'id' | 'updatedLabel'>) => void;

  toggleFeatureFlag: (key: string, enabledGlobally: boolean, note?: string) => void;
  updateFeatureFlagRollout: (key: string, rolloutPercentage: number) => void;

  updateTicketStatus: (
    ticketId: string,
    status: SupportTicket['status'],
    resolutionNote?: string,
  ) => void;

  updateIncidentStatus: (
    incidentId: string,
    status: PlatformIncident['status'],
    mitigationSummary?: string,
  ) => void;

  createAndPublishAnnouncement: (params: {
    title: string;
    body: string;
    audience: PlatformAnnouncement['audience'];
    severity: PlatformAnnouncement['severity'];
    publishNow: boolean;
  }) => void;
  publishExistingAnnouncement: (announcementId: string) => void;

  toggleModelStatus: (modelId: string, status: AIModelConfig['status']) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettingsState>) => void;
  resetSuperAdminStore: () => void;
}

function getInitialData() {
  return {
    isPlatformAuthenticated: false,
    platformSession: { ...DEMO_PLATFORM_OPERATORS[0] },
    organizations: INITIAL_PLATFORM_ORGS.map((o) => ({ ...o })),
    users: INITIAL_PLATFORM_USERS.map((u) => ({ ...u })),
    subscriptions: INITIAL_PLATFORM_SUBSCRIPTIONS.map((s) => ({ ...s })),
    planVersions: INITIAL_PLAN_VERSIONS.map((p) => ({
      ...p,
      enabledModules: [...p.enabledModules],
    })),
    invoices: INITIAL_PLATFORM_INVOICES.map((i) => ({ ...i })),
    serviceHealth: INITIAL_SERVICE_HEALTH.map((h) => ({ ...h })),
    incidents: INITIAL_PLATFORM_INCIDENTS.map((i) => ({
      ...i,
      affectedServices: [...i.affectedServices],
    })),
    supportTickets: INITIAL_SUPPORT_TICKETS.map((t) => ({ ...t })),
    featureFlags: INITIAL_FEATURE_FLAGS.map((f) => ({
      ...f,
      targetOrganizationIds: [...f.targetOrganizationIds],
    })),
    announcements: INITIAL_ANNOUNCEMENTS.map((a) => ({ ...a })),
    aiModels: INITIAL_AI_MODELS.map((m) => ({
      ...m,
      supportedLanguages: [...m.supportedLanguages],
    })),
    connectorMonitors: INITIAL_CONNECTOR_MONITORS.map((c) => ({ ...c })),
    platformAuditEvents: INITIAL_PLATFORM_AUDIT_EVENTS.map((a) => Object.freeze({ ...a })),
    platformSettings: { ...INITIAL_PLATFORM_SETTINGS },
  };
}

export const useSuperAdminStore = create<SuperAdminStoreState>((set, get) => ({
  ...getInitialData(),

  signInPlatformAdmin: (role = 'Platform Super Admin', email) => {
    const template =
      DEMO_PLATFORM_OPERATORS.find((op) => op.role === role) ?? DEMO_PLATFORM_OPERATORS[0];
    const session: PlatformAdminSession = {
      ...template,
      email: email?.trim() ? email.trim() : template.email,
    };
    set((s) => ({
      isPlatformAuthenticated: true,
      platformSession: session,
      platformAuditEvents: [
        buildAudit(
          session,
          'Security',
          'platform_admin.signed_in_simulated',
          'PlatformPortal',
          session.id,
          `Signed in to simulated portal as ${session.role}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  switchPlatformRole: (role) => {
    const template =
      DEMO_PLATFORM_OPERATORS.find((op) => op.role === role) ?? DEMO_PLATFORM_OPERATORS[0];
    set((s) => ({
      platformSession: { ...template },
      platformAuditEvents: [
        buildAudit(
          template,
          'Security',
          'platform_role.preview_switched',
          'PlatformSession',
          template.id,
          `Preview role switched to ${role}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  signOutPlatformAdmin: () => {
    set({ isPlatformAuthenticated: false });
  },

  suspendOrganization: (orgId, reason) => {
    const cleanReason = reason.trim();
    if (get().platformSettings.requireSuspensionReason && cleanReason.length < 8) {
      return {
        ok: false,
        error: 'Suspension requires a documented audit reason (at least 8 characters).',
      };
    }
    const actor = get().platformSession;
    set((s) => ({
      organizations: s.organizations.map((org) =>
        org.id === orgId
          ? {
              ...org,
              lifecycleStatus: 'Suspended',
              subscriptionStatus: 'Suspended',
              suspensionReason: cleanReason,
              suspendedAtLabel: 'Just now · Sim',
            }
          : org,
      ),
      subscriptions: s.subscriptions.map((sub) =>
        sub.organizationId === orgId ? { ...sub, status: 'Suspended' } : sub,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Tenant Lifecycle',
          'organization.suspended',
          'Organization',
          orgId,
          cleanReason,
        ),
        ...s.platformAuditEvents,
      ],
    }));
    return { ok: true };
  },

  reactivateOrganization: (orgId, note) => {
    const actor = get().platformSession;
    set((s) => ({
      organizations: s.organizations.map((org) =>
        org.id === orgId
          ? {
              ...org,
              lifecycleStatus: 'Active',
              subscriptionStatus: 'Active',
              suspensionReason: undefined,
            }
          : org,
      ),
      subscriptions: s.subscriptions.map((sub) =>
        sub.organizationId === orgId ? { ...sub, status: 'Active' } : sub,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Tenant Lifecycle',
          'organization.reactivated',
          'Organization',
          orgId,
          note.trim() || 'Tenant workspace reactivated by platform operations',
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  updatePlatformUserStatus: (userId, status, note) => {
    const actor = get().platformSession;
    set((s) => ({
      users: s.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              accountStatus: status,
              lockoutReason: status === 'Active' ? undefined : u.lockoutReason,
            }
          : u,
      ),
      platformAuditEvents: [
        buildAudit(actor, 'Security', 'platform_user.status_updated', 'PlatformUser', userId, note),
        ...s.platformAuditEvents,
      ],
    }));
  },

  updateSubscriptionPlanOrStatus: (subId, patch, reason) => {
    const actor = get().platformSession;
    set((s) => ({
      subscriptions: s.subscriptions.map((sub) => (sub.id === subId ? { ...sub, ...patch } : sub)),
      platformAuditEvents: [
        buildAudit(actor, 'Billing & Plans', 'subscription.updated', 'Subscription', subId, reason),
        ...s.platformAuditEvents,
      ],
    }));
  },

  createPlanVersion: (plan) => {
    const actor = get().platformSession;
    const id = `PLN-${Date.now().toString().slice(-5)}`;
    set((s) => ({
      planVersions: [{ ...plan, id, updatedLabel: 'Just now' }, ...s.planVersions],
      platformAuditEvents: [
        buildAudit(
          actor,
          'Billing & Plans',
          'plan_version.created',
          'PlanVersion',
          id,
          `Created ${plan.tierName} ${plan.versionTag}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  toggleFeatureFlag: (key, enabledGlobally, note) => {
    const actor = get().platformSession;
    set((s) => ({
      featureFlags: s.featureFlags.map((flag) =>
        flag.key === key
          ? {
              ...flag,
              enabledGlobally,
              rolloutPercentage: enabledGlobally ? 100 : flag.rolloutPercentage,
              note: note?.trim() || flag.note,
            }
          : flag,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Feature Flags',
          'feature_flag.toggled',
          'FeatureFlag',
          key,
          note?.trim() || `Global rollout set to ${enabledGlobally ? 'Enabled' : 'Targeted'}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  updateFeatureFlagRollout: (key, rolloutPercentage) => {
    const actor = get().platformSession;
    set((s) => ({
      featureFlags: s.featureFlags.map((flag) =>
        flag.key === key ? { ...flag, rolloutPercentage } : flag,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Feature Flags',
          'feature_flag.rollout_changed',
          'FeatureFlag',
          key,
          `Targeted rollout updated to ${rolloutPercentage}%`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  updateTicketStatus: (ticketId, status, resolutionNote) => {
    const actor = get().platformSession;
    set((s) => ({
      supportTickets: s.supportTickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status,
              updatedLabel: 'Just now',
              resolutionNote: resolutionNote ?? t.resolutionNote,
            }
          : t,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Support',
          'support_ticket.updated',
          'SupportTicket',
          ticketId,
          `Ticket marked ${status}${resolutionNote ? `: ${resolutionNote}` : ''}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  updateIncidentStatus: (incidentId, status, mitigationSummary) => {
    const actor = get().platformSession;
    set((s) => ({
      incidents: s.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              status,
              mitigationSummary: mitigationSummary?.trim() || inc.mitigationSummary,
            }
          : inc,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Tenant Lifecycle',
          'platform_incident.updated',
          'PlatformIncident',
          incidentId,
          `Status changed to ${status}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  createAndPublishAnnouncement: ({ title, body, audience, severity, publishNow }) => {
    const actor = get().platformSession;
    const id = `ANN-${Date.now().toString().slice(-4)}`;
    const next: PlatformAnnouncement = {
      id,
      title,
      body,
      audience,
      severity,
      status: publishNow ? 'Published' : 'Draft',
      publishedAtLabel: publishNow ? 'Just now · Published' : undefined,
    };
    set((s) => ({
      announcements: [next, ...s.announcements],
      platformAuditEvents: [
        buildAudit(
          actor,
          'Platform Settings',
          publishNow ? 'announcement.published' : 'announcement.drafted',
          'Announcement',
          id,
          `${title} (${audience})`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
    if (publishNow) {
      const targetWorkspaces =
        audience === 'Trial Workspaces'
          ? ['ws-coldchain']
          : ['ws-primary', 'ws-west-freight', 'ws-coldchain'];
      const notifStore = useNotificationsStore.getState();
      targetWorkspaces.forEach((wsId) => {
        notifStore.addNotification({
          id: `NOTIF-PLAT-${id}-${wsId}`,
          workspaceId: wsId,
          category: 'System',
          title: `[Platform Notice] ${title}`,
          message: body,
          timestampLabel: 'Just now · Platform',
          read: false,
          targetRoute: '/app/notifications',
          severity: severity === 'Important' ? 'coral' : 'powder',
        });
      });
    }
  },

  publishExistingAnnouncement: (announcementId) => {
    const target = get().announcements.find((a) => a.id === announcementId);
    if (!target || target.status === 'Published') return;
    const actor = get().platformSession;
    set((s) => ({
      announcements: s.announcements.map((a) =>
        a.id === announcementId
          ? { ...a, status: 'Published', publishedAtLabel: 'Just now · Published' }
          : a,
      ),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Platform Settings',
          'announcement.published',
          'Announcement',
          announcementId,
          `Published ${target.title}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
    const notifStore = useNotificationsStore.getState();
    ['ws-primary', 'ws-west-freight', 'ws-coldchain'].forEach((wsId) => {
      notifStore.addNotification({
        id: `NOTIF-PLAT-${announcementId}-${wsId}`,
        workspaceId: wsId,
        category: 'System',
        title: `[Platform Notice] ${target.title}`,
        message: target.body,
        timestampLabel: 'Just now · Platform',
        read: false,
        targetRoute: '/app/notifications',
        severity: target.severity === 'Important' ? 'coral' : 'powder',
      });
    });
  },

  toggleModelStatus: (modelId, status) => {
    const actor = get().platformSession;
    set((s) => ({
      aiModels: s.aiModels.map((m) => (m.id === modelId ? { ...m, status } : m)),
      platformAuditEvents: [
        buildAudit(
          actor,
          'Platform Settings',
          'ai_model.status_updated',
          'AIModel',
          modelId,
          `Model state updated to ${status}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  updatePlatformSettings: (patch) => {
    const actor = get().platformSession;
    set((s) => ({
      platformSettings: { ...s.platformSettings, ...patch },
      platformAuditEvents: [
        buildAudit(
          actor,
          'Platform Settings',
          'platform_settings.updated',
          'PlatformSettings',
          'GLOBAL',
          `Updated platform settings: ${Object.keys(patch).join(', ')}`,
        ),
        ...s.platformAuditEvents,
      ],
    }));
  },

  resetSuperAdminStore: () => set(getInitialData()),
}));
