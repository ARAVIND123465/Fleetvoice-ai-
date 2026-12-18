import { beforeEach, describe, expect, it } from 'vitest';
import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import { aggregateWorkspaceUsage } from '@/services/usageAggregation.service';
import { useUsageStore } from '@/stores/usage.store';
import type { UsageEvent } from '@/types/usage.types';

describe('Task 19 — Usage Event Aggregation, Idempotency, Zero/Unlimited Bounds & Store Scoping', () => {
  beforeEach(() => {
    useUsageStore.getState().resetUsageStore();
  });

  it('deduplicates idempotency keys, rejects negative/NaN quantities, separates non-billable tests, and handles 0/null bounds', () => {
    const events: UsageEvent[] = [
      {
        id: 'E1',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-12',
        resourceType: 'voice_call_minutes',
        quantity: 1200,
        unit: 'minutes',
        eventTimestampIso: '2026-12-10T10:00:00Z',
        billingEligibility: 'Billable Preview',
        idempotencyKey: 'dup-key-1',
      },
      {
        id: 'E2-DUP',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-12',
        resourceType: 'voice_call_minutes',
        quantity: 1200,
        unit: 'minutes',
        eventTimestampIso: '2026-12-10T10:00:01Z',
        billingEligibility: 'Billable Preview',
        idempotencyKey: 'dup-key-1',
      },
      {
        id: 'E3-NEG',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-12',
        resourceType: 'voice_call_minutes',
        quantity: -40,
        unit: 'minutes',
        eventTimestampIso: '2026-12-10T10:05:00Z',
        billingEligibility: 'Billable Preview',
        idempotencyKey: 'neg-key-1',
      },
      {
        id: 'E4-NAN',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-12',
        resourceType: 'voice_call_minutes',
        quantity: Number.NaN,
        unit: 'minutes',
        eventTimestampIso: '2026-12-10T10:06:00Z',
        billingEligibility: 'Billable Preview',
        idempotencyKey: 'nan-key-1',
      },
      {
        id: 'E5-TEST',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-12',
        resourceType: 'voice_call_minutes',
        quantity: 350,
        unit: 'minutes',
        eventTimestampIso: '2026-12-10T10:07:00Z',
        billingEligibility: 'Non-Billable Test',
        idempotencyKey: 'test-key-1',
      },
      {
        id: 'E6-WAIVED',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-12',
        resourceType: 'workflow_executions',
        quantity: 15,
        unit: 'executions',
        eventTimestampIso: '2026-12-10T10:08:00Z',
        billingEligibility: 'Retry Waived',
        idempotencyKey: 'waive-key-1',
      },
      {
        id: 'E7-PREV-PERIOD',
        workspaceId: 'ws-primary',
        billingPeriodId: 'BP-2026-11',
        resourceType: 'voice_call_minutes',
        quantity: 900,
        unit: 'minutes',
        eventTimestampIso: '2026-11-20T10:00:00Z',
        billingEligibility: 'Billable Preview',
        idempotencyKey: 'prev-key-1',
      },
    ];

    const summary = aggregateWorkspaceUsage({
      workspaceId: 'ws-primary',
      billingPeriodId: 'BP-2026-12',
      currency: 'INR',
      entitlements: {
        ...SUBSCRIPTION_PLANS.starter.entitlements,
        includedWorkflowExecutionsPerMonth: 0,
      },
      events,
      resourceCounts: { activeVehicles: 4, activeVoiceAgents: 2, teamMembers: 5 },
    });

    expect(summary.metrics.voice_call_minutes.consumedQuantity).toBe(1200);
    expect(summary.metrics.voice_call_minutes.nonBillableTestQuantity).toBe(350);
    expect(summary.metrics.voice_call_minutes.excludedDuplicateOrInvalidCount).toBe(3);
    expect(summary.duplicateOrInvalidCount).toBe(3);

    expect(summary.metrics.workflow_executions.includedAllowance).toBe(0);
    expect(summary.metrics.workflow_executions.usagePct).toBe(0);
    expect(summary.metrics.workflow_executions.state).toBe('Limit reached');
    expect(summary.metrics.workflow_executions.nonBillableTestQuantity).toBe(15);

    expect(summary.metrics.voice_conversations.includedAllowance).toBeNull();
    expect(summary.metrics.voice_conversations.usagePct).toBeNull();
    expect(summary.metrics.voice_conversations.state).toBe('Unlimited demonstration allowance');

    const first = useUsageStore.getState().recordSimulatedUsageEvent({
      id: 'U-A',
      workspaceId: 'ws-primary',
      billingPeriodId: 'BP-2026-12',
      resourceType: 'api_requests',
      quantity: 50,
      unit: 'requests',
      eventTimestampIso: '2026-12-18T09:00:00Z',
      billingEligibility: 'Billable Preview',
      idempotencyKey: 'unique-api-50',
    });
    const second = useUsageStore.getState().recordSimulatedUsageEvent({
      id: 'U-B',
      workspaceId: 'ws-primary',
      billingPeriodId: 'BP-2026-12',
      resourceType: 'api_requests',
      quantity: 50,
      unit: 'requests',
      eventTimestampIso: '2026-12-18T09:00:01Z',
      billingEligibility: 'Billable Preview',
      idempotencyKey: 'unique-api-50',
    });
    expect(first.accepted).toBe(true);
    expect(second.duplicateBlocked).toBe(true);

    // Billing period selection switch
    useUsageStore.getState().setBillingPeriodId('BP-2026-11');
    expect(useUsageStore.getState().selectedBillingPeriodId).toBe('BP-2026-11');
  });
});
