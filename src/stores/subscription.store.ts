import { create } from 'zustand';
import { INITIAL_SUBSCRIPTIONS } from '@/data/subscriptions.mock';
import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import type {
  BillingCycle,
  OrganizationSubscription,
  SubscriptionChangeRequest,
  SubscriptionTierId,
} from '@/types/subscription.types';
import { useNotificationsStore } from './notifications.store';
import { useWorkspaceStore } from './workspace.store';

function cloneSubscriptions(): OrganizationSubscription[] {
  return INITIAL_SUBSCRIPTIONS.map((s) => ({
    ...s,
    currentPeriod: { ...s.currentPeriod },
    customOverrides: s.customOverrides ? { ...s.customOverrides } : undefined,
  }));
}

export interface SubscriptionStoreState {
  subscriptions: OrganizationSubscription[];
  changeHistory: SubscriptionChangeRequest[];

  applyPlanChange: (params: {
    workspaceId: string;
    targetPlanId: SubscriptionTierId;
    targetCycle: BillingCycle;
    exceedsDowngradeLimits: boolean;
    limitWarnings: string[];
    prorationMinorUnits: number;
    actorName: string;
  }) => OrganizationSubscription | null;

  pauseSubscription: (workspaceId: string, reason: string) => void;
  scheduleCancellation: (workspaceId: string, reason: string) => void;
  reactivateSubscription: (workspaceId: string) => void;
  previewRenewal: (workspaceId: string) => void;
  resetSubscriptionStore: () => void;
}

export const useSubscriptionStore = create<SubscriptionStoreState>((set, get) => ({
  subscriptions: cloneSubscriptions(),
  changeHistory: [],

  applyPlanChange: ({
    workspaceId,
    targetPlanId,
    targetCycle,
    exceedsDowngradeLimits,
    limitWarnings,
    prorationMinorUnits,
    actorName,
  }) => {
    const existing = get().subscriptions.find((s) => s.workspaceId === workspaceId);
    if (!existing) return null;

    const updated: OrganizationSubscription = {
      ...existing,
      planId: targetPlanId,
      billingCycle: targetCycle,
      status: 'Active',
      cancellationScheduledForIso: null,
      lastUpdatedLabel: 'Just now (Simulated Plan Change)',
    };

    const reqRecord: SubscriptionChangeRequest = {
      id: `SCHG-${Date.now().toString().slice(-4)}`,
      workspaceId,
      subscriptionId: existing.id,
      fromPlanId: existing.planId,
      toPlanId: targetPlanId,
      targetCycle,
      effectiveDatePreview: existing.currentPeriod.endDateIso,
      prorationEstimateMinorUnits: prorationMinorUnits,
      currency: 'INR',
      exceedsDowngradeLimits,
      limitWarnings,
      requestedBy: actorName,
      requestedAt: 'Just now (Simulated)',
      status: 'Applied (Simulated)',
    };

    set((state) => ({
      subscriptions: state.subscriptions.map((s) => (s.workspaceId === workspaceId ? updated : s)),
      changeHistory: [reqRecord, ...state.changeHistory],
    }));

    // Keep sidebar/workspace badge aligned with active mock subscription tier
    useWorkspaceStore.setState((wsState) => ({
      workspaces: wsState.workspaces.map((w) =>
        w.id === workspaceId ? { ...w, plan: SUBSCRIPTION_PLANS[targetPlanId].displayBadge } : w,
      ),
    }));

    useNotificationsStore.getState().addNotification({
      id: `notif-plan-${Date.now().toString().slice(-4)}`,
      workspaceId,
      category: 'System',
      title: `Subscription plan updated to ${SUBSCRIPTION_PLANS[targetPlanId].name} (Sim)`,
      message: `Billing cycle: ${targetCycle}. Existing operational entities remain intact.`,
      timestampLabel: 'Just now',
      read: false,
      targetRoute: '/app/billing/subscription',
      severity: 'success',
    });

    return updated;
  },

  pauseSubscription: (workspaceId, reason) => {
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.workspaceId === workspaceId
          ? {
              ...s,
              status: 'Paused',
              pauseReason: reason,
              lastUpdatedLabel: 'Just now (Simulated Pause)',
            }
          : s,
      ),
    }));
  },

  scheduleCancellation: (workspaceId, reason) => {
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.workspaceId === workspaceId
          ? {
              ...s,
              status: 'Cancellation scheduled',
              cancellationScheduledForIso: s.renewalDateIso,
              cancellationReason: reason,
              lastUpdatedLabel: 'Just now (Cancellation Scheduled Sim)',
            }
          : s,
      ),
    }));
    useNotificationsStore.getState().addNotification({
      id: `notif-canc-${Date.now().toString().slice(-4)}`,
      workspaceId,
      category: 'System',
      title: 'Subscription cancellation scheduled (Simulated)',
      message: `Workspace will remain accessible until end of current period (${reason}).`,
      timestampLabel: 'Just now',
      read: false,
      targetRoute: '/app/billing/subscription',
      severity: 'coral',
    });
  },

  reactivateSubscription: (workspaceId) => {
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.workspaceId === workspaceId
          ? {
              ...s,
              status: 'Active',
              cancellationScheduledForIso: null,
              cancellationReason: undefined,
              pauseReason: undefined,
              lastUpdatedLabel: 'Just now (Reactivated Sim)',
            }
          : s,
      ),
    }));
  },

  previewRenewal: (workspaceId) => {
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.workspaceId === workspaceId
          ? {
              ...s,
              status: 'Active',
              renewalDateIso: '2027-02-01',
              lastUpdatedLabel: 'Renewal simulated to Feb 2027',
            }
          : s,
      ),
    }));
  },

  resetSubscriptionStore: () =>
    set({
      subscriptions: cloneSubscriptions(),
      changeHistory: [],
    }),
}));
