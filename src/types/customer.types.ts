import type { WorkspaceRegion } from './fleet.types';
import type { VoiceLanguage } from './onboarding.types';

export type CustomerCategory =
  | 'Retail Distribution'
  | 'Automotive & Industrial'
  | 'Pharma & Cold-Chain'
  | 'FMCG & Foods'
  | 'E-Commerce Fulfillment';

export type CustomerStatus = 'Active' | 'Paused' | 'Archived';

export interface Customer {
  id: string;
  workspaceId: string;
  companyName: string;
  contactPerson: string;
  demoContactDetails: string;
  category: CustomerCategory;
  billingAddressPlaceholder: string;
  preferredLanguage: VoiceLanguage;
  notificationPreferences: string[];
  status: CustomerStatus;
  region: WorkspaceRegion;
}

export type WarehouseLocationType =
  | 'Warehouse'
  | 'Distribution center'
  | 'Fleet depot'
  | 'Customer delivery location'
  | 'Transfer hub';

export type LocationStatus = 'Operational' | 'Congested' | 'Scheduled maintenance';

export interface Warehouse {
  id: string;
  workspaceId: string;
  name: string;
  locationType: WarehouseLocationType;
  demoAddress: string;
  city: string;
  state: string;
  region: WorkspaceRegion;
  operatingHours: string;
  demoContactDetails: string;
  loadingInstructions: string;
  status: LocationStatus;
}
