import type { VoiceLanguage } from './onboarding.types';
import type { ToolExecution } from './agentTool.types';

export type TestScenarioId =
  | 'driver-checkin'
  | 'salem-breakdown'
  | 'shipment-delayed'
  | 'warehouse-waiting'
  | 'customer-eta'
  | 'delivery-confirmation'
  | 'verification-failure'
  | 'tool-failure'
  | 'approval-rejected';

export type SimulationPlaybackState = 'idle' | 'running' | 'paused' | 'completed' | 'ended';

export interface ConversationMessage {
  id: string;
  speaker: 'Agent' | 'Caller' | 'System';
  text: string;
  timestamp: string;
  language?: VoiceLanguage;
}

export interface TestScenarioStep {
  delayMs: number;
  message?: ConversationMessage;
  toolExecution?: ToolExecution;
}

export interface TestScenario {
  id: TestScenarioId;
  title: string;
  category: string;
  description: string;
  defaultLanguage: VoiceLanguage;
  simulatedLatencyMs: number;
  stepsByLanguage: Partial<Record<VoiceLanguage, ReadonlyArray<TestScenarioStep>>>;
  defaultSteps: ReadonlyArray<TestScenarioStep>;
  expectedOutcome: string;
  requiresHumanApproval: boolean;
}

export interface TestConversation {
  id: string;
  agentId: string;
  workspaceId: string;
  scenarioId: TestScenarioId;
  scenarioTitle: string;
  language: VoiceLanguage;
  startedAt: string;
  durationSec: number;
  avgLatencyMs: number;
  status: 'Completed' | 'Escalated' | 'Failed';
  messages: ConversationMessage[];
  toolExecutions: ToolExecution[];
  operationalOutcome: string;
}

export interface AgentAnalytics {
  totalConversations: number;
  completedConversations: number;
  escalatedConversations: number;
  failedConversations: number;
  avgDurationSec: number;
  avgLatencyMs: number;
  toolSuccessRatePct: number;
  humanApprovalFrequencyPct: number;
  volumeSeries: ReadonlyArray<{ label: string; conversations: number; completed: number }>;
  outcomeSeries: ReadonlyArray<{ outcome: string; count: number }>;
  languageSeries: ReadonlyArray<{ language: string; count: number }>;
  toolUsageSeries: ReadonlyArray<{ status: string; count: number }>;
}
