import { SIMULATED_BILLING_RATES_BY_CURRENCY } from '@/data/subscriptionPlans.mock';
import type { BillingCurrency } from '@/types/billing.types';
import type { PlanEntitlement } from '@/types/subscription.types';
import type {
  AllowanceState,
  UsageAllowance,
  UsageEvent,
  UsageMetric,
  UsageResourceType,
  UsageSummary,
} from '@/types/usage.types';

export function buildPlanAllowances(
  entitlements: PlanEntitlement,
  hasOverrides = false,
): UsageAllowance[] {
  return [
    {
      resourceType: 'voice_call_minutes',
      label: 'Monthly Voice Call Minutes',
      unit: 'minutes',
      isMeteredConsumption: true,
      includedLimit: entitlements.includedVoiceMinutesPerMonth,
      isCustomOverride: hasOverrides,
    },
    {
      resourceType: 'voice_conversations',
      label: 'Monthly Voice Conversations',
      unit: 'calls',
      isMeteredConsumption: true,
      includedLimit: null,
    },
    {
      resourceType: 'stt_minutes',
      label: 'Speech-to-Text Processing',
      unit: 'minutes',
      isMeteredConsumption: true,
      includedLimit: entitlements.includedVoiceMinutesPerMonth,
    },
    {
      resourceType: 'tts_characters',
      label: 'Text-to-Speech Characters',
      unit: 'characters',
      isMeteredConsumption: true,
      includedLimit:
        entitlements.includedVoiceMinutesPerMonth !== null
          ? entitlements.includedVoiceMinutesPerMonth * 450
          : null,
    },
    {
      resourceType: 'llm_input_tokens',
      label: 'LLM Input Tokens',
      unit: 'tokens',
      isMeteredConsumption: true,
      includedLimit: entitlements.includedAiTokensPerMonth,
    },
    {
      resourceType: 'llm_output_tokens',
      label: 'LLM Output Tokens',
      unit: 'tokens',
      isMeteredConsumption: true,
      includedLimit: entitlements.includedAiTokensPerMonth,
    },
    {
      resourceType: 'embedding_requests',
      label: 'Embedding Requests',
      unit: 'requests',
      isMeteredConsumption: true,
      includedLimit: null,
    },
    {
      resourceType: 'workflow_executions',
      label: 'Monthly Workflow Executions',
      unit: 'executions',
      isMeteredConsumption: true,
      includedLimit: entitlements.includedWorkflowExecutionsPerMonth,
    },
    {
      resourceType: 'business_tool_executions',
      label: 'Business Tool Executions',
      unit: 'executions',
      isMeteredConsumption: true,
      includedLimit: null,
    },
    {
      resourceType: 'api_requests',
      label: 'Custom API Requests (Sim)',
      unit: 'requests',
      isMeteredConsumption: true,
      includedLimit: null,
    },
    {
      resourceType: 'mcp_tool_executions',
      label: 'MCP Tool Executions (Sim)',
      unit: 'executions',
      isMeteredConsumption: true,
      includedLimit: null,
    },
    {
      resourceType: 'knowledge_retrieval_requests',
      label: 'Knowledge Retrieval Queries',
      unit: 'requests',
      isMeteredConsumption: true,
      includedLimit: null,
    },
    {
      resourceType: 'document_storage_mb',
      label: 'Knowledge Document Storage',
      unit: 'MB',
      isMeteredConsumption: false,
      includedLimit: entitlements.includedKnowledgeStorageMb,
    },
    {
      resourceType: 'active_vehicles',
      label: 'Active Fleet Vehicles',
      unit: 'count',
      isMeteredConsumption: false,
      includedLimit: entitlements.maxActiveVehicles,
    },
    {
      resourceType: 'active_voice_agents',
      label: 'Active Voice Agents',
      unit: 'count',
      isMeteredConsumption: false,
      includedLimit: entitlements.maxVoiceAgents,
    },
    {
      resourceType: 'team_members',
      label: 'Team Members & Invitations',
      unit: 'count',
      isMeteredConsumption: false,
      includedLimit: entitlements.maxTeamMembers,
    },
  ];
}

function classifyAllowanceState(params: {
  consumed: number;
  limit: number | null;
  isCustomOverride?: boolean;
}): AllowanceState {
  const { consumed, limit, isCustomOverride } = params;
  if (limit === null) return 'Unlimited demonstration allowance';
  if (isCustomOverride) return 'Custom allowance';
  if (limit === 0) return consumed > 0 ? 'Overage preview' : 'Limit reached';
  if (consumed > limit) return 'Overage preview';
  if (consumed === limit) return 'Limit reached';
  if (consumed >= limit * 0.75) return 'Approaching limit';
  return 'Within allowance';
}

export function aggregateWorkspaceUsage(params: {
  workspaceId: string;
  billingPeriodId: string;
  currency: BillingCurrency;
  entitlements: PlanEntitlement;
  events: ReadonlyArray<UsageEvent>;
  resourceCounts: {
    activeVehicles: number;
    activeVoiceAgents: number;
    teamMembers: number;
  };
  hasCustomOverrides?: boolean;
}): UsageSummary {
  const {
    workspaceId,
    billingPeriodId,
    currency,
    entitlements,
    events,
    resourceCounts,
    hasCustomOverrides = false,
  } = params;

  const seenIdempotencyKeys = new Set<string>();
  let validEventsCount = 0;
  let duplicateOrInvalidCount = 0;

  const billableMap = new Map<UsageResourceType, number>();
  const nonBillableMap = new Map<UsageResourceType, number>();
  const rejectedPerResource = new Map<UsageResourceType, number>();

  for (const ev of events) {
    if (ev.workspaceId !== workspaceId || ev.billingPeriodId !== billingPeriodId) continue;

    // Prevent negative/NaN quantities or duplicate idempotency keys
    if (
      !Number.isFinite(ev.quantity) ||
      ev.quantity < 0 ||
      !ev.idempotencyKey ||
      seenIdempotencyKeys.has(ev.idempotencyKey)
    ) {
      duplicateOrInvalidCount += 1;
      rejectedPerResource.set(ev.resourceType, (rejectedPerResource.get(ev.resourceType) ?? 0) + 1);
      continue;
    }

    seenIdempotencyKeys.add(ev.idempotencyKey);
    validEventsCount += 1;

    if (ev.billingEligibility === 'Billable Preview') {
      billableMap.set(ev.resourceType, (billableMap.get(ev.resourceType) ?? 0) + ev.quantity);
    } else {
      nonBillableMap.set(ev.resourceType, (nonBillableMap.get(ev.resourceType) ?? 0) + ev.quantity);
    }
  }

  // Concurrent resource counts mirror live shared entities cleanly
  billableMap.set('active_vehicles', resourceCounts.activeVehicles);
  billableMap.set('active_voice_agents', resourceCounts.activeVoiceAgents);
  billableMap.set('team_members', resourceCounts.teamMembers);

  const rates = SIMULATED_BILLING_RATES_BY_CURRENCY[currency] ?? [];
  const rateByResource = new Map(rates.map((r) => [r.resourceType, r.unitRateMinorUnits]));

  const allowances = buildPlanAllowances(entitlements, hasCustomOverrides);
  const metricsRecord = {} as Record<UsageResourceType, UsageMetric>;
  let totalOverageMinorUnits = 0;

  for (const item of allowances) {
    const consumed = billableMap.get(item.resourceType) ?? 0;
    const nonBillable = nonBillableMap.get(item.resourceType) ?? 0;
    const limit = item.includedLimit;

    const remaining = limit === null ? null : Math.max(0, limit - consumed);
    const overage = limit === null ? 0 : Math.max(0, consumed - limit);

    let usagePct: number | null = null;
    if (limit !== null) {
      usagePct =
        limit === 0
          ? consumed > 0
            ? 100
            : 0
          : Math.min(999, Math.round((consumed / limit) * 100));
    }

    const rate = rateByResource.get(item.resourceType) ?? null;
    let estimatedOverageMinorUnits = 0;
    if (overage > 0 && rate !== null) {
      if (
        item.resourceType === 'llm_input_tokens' ||
        item.resourceType === 'llm_output_tokens' ||
        item.resourceType === 'tts_characters'
      ) {
        estimatedOverageMinorUnits = Math.round((overage / 1000) * rate);
      } else {
        estimatedOverageMinorUnits = Math.round(overage * rate);
      }
    }

    totalOverageMinorUnits += estimatedOverageMinorUnits;

    metricsRecord[item.resourceType] = {
      resourceType: item.resourceType,
      label: item.label,
      unit: item.unit,
      isMeteredConsumption: item.isMeteredConsumption,
      consumedQuantity: consumed,
      nonBillableTestQuantity: nonBillable,
      includedAllowance: limit,
      remainingAllowance: remaining,
      usagePct,
      overageQuantity: overage,
      estimatedOverageMinorUnits,
      state: classifyAllowanceState({
        consumed,
        limit,
        isCustomOverride: item.isCustomOverride,
      }),
      excludedDuplicateOrInvalidCount: rejectedPerResource.get(item.resourceType) ?? 0,
    };
  }

  return {
    workspaceId,
    billingPeriodId,
    currency,
    metrics: metricsRecord,
    totalEstimatedOverageMinorUnits: totalOverageMinorUnits,
    validEventsCount,
    duplicateOrInvalidCount,
  };
}
