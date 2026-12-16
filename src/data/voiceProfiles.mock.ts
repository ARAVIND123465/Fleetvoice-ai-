import type {
  AIProviderId,
  ApprovalRule,
  EscalationRule,
  SafetyConfiguration,
  VoiceProfile,
} from '@/types/voiceAgent.types';

export const SIMULATED_VOICE_PROFILES: ReadonlyArray<VoiceProfile> = [
  {
    id: 'vp-en-arjun',
    name: 'Arjun · Control Desk',
    language: 'English',
    accent: 'Indian English (Neutral)',
    tone: 'Calm & Operational',
    sampleLine: 'Hello, this is FleetVoice AI calling regarding shipment SHP-4812.',
  },
  {
    id: 'vp-ta-kavya',
    name: 'Kavya · Corridor Support',
    language: 'Tamil',
    accent: 'Chennai Tamil (Clear)',
    tone: 'Clear & Empathetic',
    sampleLine: 'வணக்கம், உங்கள் வாகனம் பாதுகாப்பாக நிறுத்தப்பட்டுள்ளதா என்பதை உறுதிப்படுத்தவும்.',
  },
  {
    id: 'vp-hi-rohit',
    name: 'Rohit · Highway Dispatch',
    language: 'Hindi',
    accent: 'Standard Hindi (Direct)',
    tone: 'Concise & Direct',
    sampleLine: 'नमस्ते, शिपमेंट SHP-4830 के लिए डॉक बे नंबर 6 खाली है।',
  },
  {
    id: 'vp-kn-deepa',
    name: 'Deepa · Fleet Check-In',
    language: 'Kannada',
    accent: 'Bengaluru Kannada (Warm)',
    tone: 'Calm & Operational',
    sampleLine: 'ನಮಸ್ಕಾರ, ಪೀಣ್ಯ ಡಿಪೋ ತಲುಪುವ ಸಮಯವನ್ನು ದೃಢೀಕರಿಸಿ.',
  },
];

export const PLANNED_MODEL_PROVIDERS: ReadonlyArray<{
  id: AIProviderId;
  label: string;
  availabilityLabel: string;
  suggestedModels: ReadonlyArray<string>;
}> = [
  {
    id: 'OpenAI',
    label: 'OpenAI',
    availabilityLabel: 'Planned Integration (Simulated)',
    suggestedModels: ['gpt-4o-realtime-preview', 'gpt-4o-mini', 'gpt-4.1-mini'],
  },
  {
    id: 'Google Gemini',
    label: 'Google Gemini',
    availabilityLabel: 'Planned Integration (Simulated)',
    suggestedModels: ['gemini-2.5-flash-live', 'gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  {
    id: 'Anthropic',
    label: 'Anthropic',
    availabilityLabel: 'Planned Integration (Simulated)',
    suggestedModels: ['claude-3-7-sonnet', 'claude-3-5-haiku'],
  },
  {
    id: 'Groq',
    label: 'Groq',
    availabilityLabel: 'Planned Integration (Simulated)',
    suggestedModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  },
  {
    id: 'Custom',
    label: 'Custom Provider',
    availabilityLabel: 'Planned Self-Hosted Adapter (Simulated)',
    suggestedModels: ['custom-logistics-v1', 'on-prem-voice-llm'],
  },
];

export const MANDATORY_SAFETY_APPROVAL_RULES: ReadonlyArray<ApprovalRule> = [
  {
    id: 'apr-rule-breakdown',
    actionKey: 'dispatch_breakdown_assistance',
    label: 'Dispatching breakdown roadside assistance',
    mandatory: true,
    thresholdNote: 'Mandatory human confirmation before external dispatch.',
  },
  {
    id: 'apr-rule-replacement',
    actionKey: 'assign_replacement_vehicle',
    label: 'Assigning replacement vehicles',
    mandatory: true,
    thresholdNote: 'Mandatory Fleet Manager or Dispatcher sign-off.',
  },
  {
    id: 'apr-rule-expense',
    actionKey: 'approve_additional_expense',
    label: 'Approving additional transportation expenses',
    mandatory: true,
    thresholdNote: 'Mandatory Operations Manager confirmation.',
  },
  {
    id: 'apr-rule-reroute',
    actionKey: 'reroute_shipment',
    label: 'Rerouting shipments across hubs',
    mandatory: true,
    thresholdNote: 'Mandatory Dispatcher confirmation.',
  },
  {
    id: 'apr-rule-customer',
    actionKey: 'sensitive_customer_comms',
    label: 'Making sensitive customer SLA/compensation communications',
    mandatory: true,
    thresholdNote: 'Mandatory supervisor approval for delay waivers.',
  },
];

export const DEFAULT_ESCALATION_RULES: ReadonlyArray<EscalationRule> = [
  {
    id: 'esc-1',
    trigger: 'Driver reports vehicle accident, medical issue, or highway hazard',
    targetRole: 'Operations Manager',
    priority: 'Critical',
  },
  {
    id: 'esc-2',
    trigger: 'Caller identity fails two verification attempts',
    targetRole: 'Dispatcher',
    priority: 'High',
  },
  {
    id: 'esc-3',
    trigger: 'Delay exceeds 45 minutes against promised customer SLA window',
    targetRole: 'Dispatcher',
    priority: 'High',
  },
];

export function createDefaultSafetyConfig(): SafetyConfiguration {
  return {
    escalationRules: DEFAULT_ESCALATION_RULES.map((r) => ({ ...r })),
    approvalRules: MANDATORY_SAFETY_APPROVAL_RULES.map((r) => ({ ...r })),
    maxToolActionsPerCall: 5,
    dataAccessScope: 'Assigned Workspace Shipments & Vehicles Only',
    driverSafetyNotice:
      'Always confirm vehicle is safely parked before collecting breakdown details.',
    requireRecordingConsent: true,
    emergencyGuidance:
      'Advise driver to dial local emergency services (112) first if anyone is injured before escalating to Operations Manager.',
    failedVerificationHandling:
      'Do not disclose cargo details or customer addresses; transfer immediately to live Dispatcher.',
    toolFailureHandling:
      'Never report a completed update if a business tool returns Failed; notify caller and create manual escalation note.',
  };
}
