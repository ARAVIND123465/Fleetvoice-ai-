import { useMemo } from 'react';
import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import { useSubscriptionStore } from '@/stores/subscription.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useSubscription() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);
  const changeHistory = useSubscriptionStore((s) => s.changeHistory);
  const applyPlanChange = useSubscriptionStore((s) => s.applyPlanChange);
  const pauseSubscription = useSubscriptionStore((s) => s.pauseSubscription);
  const scheduleCancellation = useSubscriptionStore((s) => s.scheduleCancellation);
  const reactivateSubscription = useSubscriptionStore((s) => s.reactivateSubscription);
  const previewRenewal = useSubscriptionStore((s) => s.previewRenewal);

  const subscription = useMemo(
    () => subscriptions.find((s) => s.workspaceId === activeWorkspace.id) ?? subscriptions[0],
    [subscriptions, activeWorkspace.id],
  );

  const currentPlan = SUBSCRIPTION_PLANS[subscription.planId];

  const workspaceChangeHistory = useMemo(
    () => changeHistory.filter((c) => c.workspaceId === activeWorkspace.id),
    [changeHistory, activeWorkspace.id],
  );

  return {
    activeWorkspace,
    subscription,
    currentPlan,
    workspaceChangeHistory,
    applyPlanChange,
    pauseSubscription,
    scheduleCancellation,
    reactivateSubscription,
    previewRenewal,
  };
}
