import type { VoiceLanguage } from './onboarding.types';

export type CampaignType =
  | 'Daily driver check-ins'
  | 'Shipment status collection'
  | 'Warehouse arrival confirmation'
  | 'Delivery confirmation'
  | 'Customer ETA updates';

export type CampaignStatus = 'Active' | 'Paused' | 'Draft';

export interface CallCampaign {
  id: string;
  workspaceId: string;
  name: string;
  campaignType: CampaignType;
  assignedAgentId: string;
  assignedAgentName: string;
  targetDriverGroup: string;
  preferredLanguage: VoiceLanguage;
  scheduleLabel: string;
  timeZone: string;
  retryPreferences: string;
  operatingHours: string;
  consentRequirement: string;
  status: CampaignStatus;
  simulatedTargetCount: number;
  lastUpdated: string;
}
