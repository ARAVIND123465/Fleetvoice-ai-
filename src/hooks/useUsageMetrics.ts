import { useMemo } from 'react';
import { aggregateWorkspaceUsage } from '@/services/usageAggregation.service';
import { useBillingStore } from '@/stores/billing.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useUsageStore } from '@/stores/usage.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useSubscription } from './useSubscription';

export function useUsageMetrics() {
  const { activeWorkspace, subscription, currentPlan } = useSubscription();
  const events = useUsageStore((s) => s.events);
  const selectedBillingPeriodId = useUsageStore((s) => s.selectedBillingPeriodId);
  const setBillingPeriodId = useUsageStore((s) => s.setBillingPeriodId);
  const profiles = useBillingStore((s) => s.profiles);

  const vehicles = useFleetStore((s) => s.vehicles);
  const agents = useVoiceAgentsStore((s) => s.agents);
  const teamInvitations = useOnboardingStore((s) => s.teamInvitations);

  const profile = useMemo(
    () => profiles.find((p) => p.workspaceId === activeWorkspace.id) ?? profiles[0],
    [profiles, activeWorkspace.id],
  );

  const resourceCounts = useMemo(
    () => ({
      activeVehicles: vehicles.filter(
        (v) => v.workspaceId === activeWorkspace.id && !v.archived && v.status !== 'Inactive',
      ).length,
      activeVoiceAgents: agents.filter(
        (a) => a.workspaceId === activeWorkspace.id && a.status !== 'Archived',
      ).length,
      teamMembers: Math.max(1, teamInvitations.length + 2),
    }),
    [vehicles, agents, teamInvitations.length, activeWorkspace.id],
  );

  const usageSummary = useMemo(
    () =>
      aggregateWorkspaceUsage({
        workspaceId: activeWorkspace.id,
        billingPeriodId: selectedBillingPeriodId,
        currency: profile.currency,
        entitlements: { ...currentPlan.entitlements, ...subscription.customOverrides },
        events,
        resourceCounts,
        hasCustomOverrides: Boolean(subscription.customOverrides),
      }),
    [
      activeWorkspace.id,
      selectedBillingPeriodId,
      profile.currency,
      currentPlan.entitlements,
      subscription.customOverrides,
      events,
      resourceCounts,
    ],
  );

  const workspaceEvents = useMemo(
    () => events.filter((e) => e.workspaceId === activeWorkspace.id),
    [events, activeWorkspace.id],
  );

  return {
    activeWorkspace,
    profile,
    selectedBillingPeriodId,
    setBillingPeriodId,
    workspaceEvents,
    resourceCounts,
    usageSummary,
  };
}
