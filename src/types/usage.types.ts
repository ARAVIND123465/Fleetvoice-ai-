import type { BillingCurrency } from './billing.types';

export type UsageResourceType =
  | 'voice_call_minutes'
  | 'voice_conversations'
  | 'stt_minutes'
  | 'tts_characters'
  | 'llm_input_tokens'
  | 'llm_output_tokens'
  | 'embedding_requests'
  | 'workflow_executions'
  | 'business_tool_executions'
  | 'api_requests'
  | 'mcp_tool_executions'
  | 'knowledge_retrieval_requests'
  | 'document_storage_mb'
  | 'active_vehicles'
  | 'active_voice_agents'
  | 'team_members';

export type UsageUnit =
  'minutes' | 'calls' | 'characters' | 'tokens' | 'requests' | 'executions' | 'MB' | 'count';

export type AIModelProviderPref =
  'OpenAI' | 'Google Gemini' | 'Anthropic' | 'Groq' | 'Local model' | 'Custom provider';

export type BillingEligibility =
  'Billable Preview' | 'Non-Billable Test' | 'Failed Waived' | 'Retry Waived';

export interface UsageEvent {
  id: string;
  workspaceId: string;
  billingPeriodId: string;
  resourceType: UsageResourceType;
  quantity: number;
  unit: UsageUnit;
  eventTimestampIso: string;
  relatedAgentId?: string;
  relatedConversationId?: string;
  relatedWorkflowId?: string;
  relatedToolExecutionId?: string;
  providerPreference?: AIModelProviderPref;
  billingEligibility: BillingEligibility;
  idempotencyKey: string;
  metadataNote?: string;
}

export type AllowanceState =
  | 'Within allowance'
  | 'Approaching limit'
  | 'Limit reached'
  | 'Overage preview'
  | 'Custom allowance'
  | 'Unlimited demonstration allowance';

export interface UsageAllowance {
  resourceType: UsageResourceType;
  label: string;
  unit: UsageUnit;
  isMeteredConsumption: boolean; // Distinguishes metered volume from concurrent resource count
  includedLimit: number | null; // null = Unlimited / Custom
  isCustomOverride?: boolean;
}

export interface UsageMetric {
  resourceType: UsageResourceType;
  label: string;
  unit: UsageUnit;
  isMeteredConsumption: boolean;
  consumedQuantity: number;
  nonBillableTestQuantity: number;
  includedAllowance: number | null;
  remainingAllowance: number | null;
  usagePct: number | null;
  overageQuantity: number;
  estimatedOverageMinorUnits: number;
  state: AllowanceState;
  excludedDuplicateOrInvalidCount: number;
}

export interface UsageSummary {
  workspaceId: string;
  billingPeriodId: string;
  currency: BillingCurrency;
  metrics: Record<UsageResourceType, UsageMetric>;
  totalEstimatedOverageMinorUnits: number;
  validEventsCount: number;
  duplicateOrInvalidCount: number;
}
