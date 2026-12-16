export type AgentStatus = 'Draft' | 'Published' | 'Paused' | 'Archived';

export type AgentCategory =
  | 'Driver Check-in'
  | 'Breakdown Assistance'
  | 'Shipment Tracking'
  | 'Warehouse Coordination'
  | 'Customer Support'
  | 'Delivery Confirmation'
  | 'Freight Booking'
  | 'Incident Escalation'
  | 'Custom';

export interface VoiceProfile {
  id: string;
  name: string;
  language: 'English' | 'Tamil' | 'Hindi' | 'Kannada';
  accent: string;
  tone: string;
  sampleLine: string;
}

export interface VoiceConfiguration {
  defaultLanguage: 'English' | 'Tamil' | 'Hindi' | 'Kannada';
  supportedLanguages: Array<'English' | 'Tamil' | 'Hindi' | 'Kannada'>;
  autoDetectLanguage: boolean;
  voiceProfileId: string;
  speakingSpeed: number;
  tone: 'Calm & Operational' | 'Clear & Empathetic' | 'Concise & Direct';
  responseStyle: 'Structured Confirmation' | 'Conversational Guidance';
  interruptionHandling: 'Pause & Listen Immediately' | 'Complete Critical Safety Prompt First';
  pronunciationNotes: string;
  openingGreeting: string;
  closingMessage: string;
}

export type AIProviderId = 'OpenAI' | 'Google Gemini' | 'Anthropic' | 'Groq' | 'Custom';

export interface ModelConfiguration {
  provider: AIProviderId;
  modelId: string;
  temperature: number;
  maxTokens: number;
  responseTimeoutSec: number;
  contextPreference: 'Compact Logistics State' | 'Full Shift & Transcript Window';
  fallbackProvider: AIProviderId;
  fallbackModelId: string;
}

export interface AgentInstructions {
  role: string;
  primaryObjective: string;
  businessContext: string;
  conversationOpening: string;
  infoToCollect: string;
  workflowSteps: string;
  allowedActions: string;
  prohibitedActions: string;
  escalationConditions: string;
  conversationClosing: string;
  systemInstructions: string;
}

export type KnowledgeCategory =
  | 'Company policies'
  | 'Driver operating procedures'
  | 'Breakdown response procedures'
  | 'Shipment handling instructions'
  | 'Warehouse procedures'
  | 'Customer support policies'
  | 'Escalation guidelines';

export interface KnowledgeSource {
  id: string;
  title: string;
  category: KnowledgeCategory;
  documentVersion: string;
  updatedAt: string;
  status: 'Verified Snapshot' | 'Planned Sync';
  excerpt: string;
}

export interface CallSettingsConfiguration {
  inboundEnabled: boolean;
  outboundEnabled: boolean;
  browserVoiceEnabled: boolean;
  maxCallDurationSec: number;
  silenceTimeoutSec: number;
  retryAttempts: number;
  operatingHours: string;
  timeZone: string;
  recordCalls: boolean;
  recordingConsentMessage: string;
  humanTransferPreference: string;
}

export interface EscalationRule {
  id: string;
  trigger: string;
  targetRole: string;
  priority: 'Critical' | 'High' | 'Medium';
}

export interface ApprovalRule {
  id: string;
  actionKey:
    | 'dispatch_breakdown_assistance'
    | 'assign_replacement_vehicle'
    | 'approve_additional_expense'
    | 'reroute_shipment'
    | 'sensitive_customer_comms';
  label: string;
  mandatory: boolean;
  thresholdNote: string;
}

export interface SafetyConfiguration {
  escalationRules: EscalationRule[];
  approvalRules: ApprovalRule[];
  maxToolActionsPerCall: number;
  dataAccessScope: 'Assigned Workspace Shipments & Vehicles Only' | 'Read-Only Dispatch Registry';
  driverSafetyNotice: string;
  requireRecordingConsent: boolean;
  emergencyGuidance: string;
  failedVerificationHandling: string;
  toolFailureHandling: string;
}
