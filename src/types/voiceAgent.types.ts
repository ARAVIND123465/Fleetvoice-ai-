import type { BusinessToolId } from './agentTool.types';
import type {
  AIProviderId,
  AgentCategory,
  AgentInstructions,
  AgentStatus,
  ApprovalRule,
  CallSettingsConfiguration,
  EscalationRule,
  KnowledgeCategory,
  KnowledgeSource,
  ModelConfiguration,
  SafetyConfiguration,
  VoiceConfiguration,
  VoiceProfile,
} from './voiceAgent.extra.types';

export type {
  AIProviderId,
  AgentCategory,
  AgentInstructions,
  AgentStatus,
  ApprovalRule,
  CallSettingsConfiguration,
  EscalationRule,
  KnowledgeCategory,
  KnowledgeSource,
  ModelConfiguration,
  SafetyConfiguration,
  VoiceConfiguration,
  VoiceProfile,
};

export interface AgentConfiguration {
  voice: VoiceConfiguration;
  model: ModelConfiguration;
  instructions: AgentInstructions;
  enabledToolIds: BusinessToolId[];
  knowledgeSourceIds: string[];
  callSettings: CallSettingsConfiguration;
  safety: SafetyConfiguration;
}

export interface AgentVersion {
  versionNumber: string;
  status: AgentStatus;
  createdAt: string;
  createdBy: string;
  changeSummary: string;
  snapshot: AgentConfiguration;
}

export interface AgentTemplate {
  id: string;
  name: string;
  category: AgentCategory;
  description: string;
  businessPurpose: string;
  exampleConversation: ReadonlyArray<{ speaker: 'Agent' | 'Caller'; line: string }>;
  recommendedConfig: AgentConfiguration;
}

export interface VoiceAgent {
  id: string;
  workspaceId: string;
  templateId: string;
  name: string;
  description: string;
  category: AgentCategory;
  status: AgentStatus;
  draftVersionNumber: string;
  publishedVersionNumber: string | null;
  simulatedConversationsCount: number;
  lastUpdated: string;
  hasUnsavedDraft: boolean;
  config: AgentConfiguration;
  versions: AgentVersion[];
}
