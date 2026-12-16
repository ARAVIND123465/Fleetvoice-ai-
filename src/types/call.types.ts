import type { ToolExecution } from './agentTool.types';
import type { CallPurpose } from './conversation.types';
import type { VoiceLanguage } from './onboarding.types';

export type LiveCallStatus =
  | 'Queued'
  | 'Ringing'
  | 'Connected'
  | 'In progress'
  | 'On hold'
  | 'Human takeover requested'
  | 'Transferred'
  | 'Completed'
  | 'Failed'
  | 'Cancelled';

export type CallDirection = 'Inbound' | 'Outbound' | 'Browser simulation';

export type ResolutionOutcome =
  'Resolved by AI' | 'Human assisted' | 'Escalated' | 'Pending approval' | 'Unresolved' | 'Failed';

export interface TranscriptEntry {
  id: string;
  speaker: 'AI Agent' | 'Caller' | 'Operator';
  timestamp: string;
  secondsOffset: number;
  language: VoiceLanguage;
  text: string;
  englishTranslation: string;
  confidencePct: number;
}

export interface CallRecording {
  id: string;
  durationSec: number;
  consentStatus: 'Automated Consent Played (Simulated)' | 'Consent Pending';
  simulationModeLabel: string;
  timelineMarkers: ReadonlyArray<{ label: string; seconds: number }>;
}

export interface ConversationSummary {
  purpose: CallPurpose;
  mainIssue: string;
  informationCollected: ReadonlyArray<string>;
  driverVerificationStatus: 'Verified' | 'Failed' | 'Not Required';
  shipmentId: string;
  actionsProposed: ReadonlyArray<string>;
  actionsSucceeded: ReadonlyArray<string>;
  actionsAwaitingApproval: ReadonlyArray<string>;
  actionsFailed: ReadonlyArray<string>;
  escalationReason: string | null;
  finalOutcome: string;
  recommendedFollowUp: string;
}

export interface CallMetadata {
  startTimeLabel: string;
  callDateIso: string;
  simulatedLatencyMs: number;
  priority: 'Critical' | 'High' | 'Normal';
  escalationIndicator: boolean;
  regionLabel: string;
}

export interface EscalationTimelineEntry {
  id: string;
  timestamp: string;
  event: string;
  actor: string;
}

export interface EscalationRequest {
  status:
    | 'None'
    | 'Takeover Requested'
    | 'Accepted by Dispatcher'
    | 'Escalated'
    | 'Returned to AI'
    | 'Resolved';
  assignedOperator: string;
  reason: string;
  requestedAt: string | null;
  timeline: EscalationTimelineEntry[];
}

export interface ConversationNote {
  id: string;
  author: string;
  role: string;
  createdAt: string;
  content: string;
}

export interface VoiceCall {
  id: string;
  workspaceId: string;
  agentId: string;
  agentName: string;
  callerName: string;
  callerRole: 'Driver' | 'Customer' | 'Depot Supervisor';
  language: VoiceLanguage;
  direction: CallDirection;
  purpose: CallPurpose;
  status: LiveCallStatus;
  resolutionOutcome: ResolutionOutcome;
  durationSec: number;
  relatedShipmentId: string;
  relatedIncidentId: string | null;
  relatedVehicleReg: string;
  metadata: CallMetadata;
  recording: CallRecording;
  summary: ConversationSummary;
  transcript: TranscriptEntry[];
  toolExecutions: ToolExecution[];
  escalation: EscalationRequest;
  notes: ConversationNote[];
}
