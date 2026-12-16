import type { VoiceLanguage } from './onboarding.types';
import type { OperationalRegion } from './fleet.types';

export type CallPurpose =
  | 'Driver check-in'
  | 'Vehicle breakdown'
  | 'Shipment delay'
  | 'Warehouse coordination'
  | 'Customer ETA update'
  | 'Delivery confirmation';

export type CallStatus =
  'Ringing' | 'Connected' | 'In progress' | 'Completed' | 'Escalated' | 'Failed';

export interface SimulatedTranscriptLine {
  speaker: 'AI Agent' | 'Caller';
  text: string;
  timeOffset: string;
}

export interface VoiceConversationRecord {
  id: string;
  workspaceId: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  participantName: string;
  participantRole: 'Driver' | 'Customer' | 'Depot Supervisor';
  voiceAgentName: string;
  language: VoiceLanguage;
  durationSec: number;
  purpose: CallPurpose;
  status: CallStatus;
  operationalOutcome: string;
  relatedShipmentId: string;
  relatedVehicleReg: string;
  aiResolved: boolean;
  dayBucket: 'Today' | 'Yesterday' | 'Earlier 7d' | 'Earlier 30d';
  summary: string;
  simulatedActions: ReadonlyArray<string>;
  transcript: ReadonlyArray<SimulatedTranscriptLine>;
}
