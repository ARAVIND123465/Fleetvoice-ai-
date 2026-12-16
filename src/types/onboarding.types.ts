export type OnboardingStepId =
  'company' | 'fleet' | 'voice-ai' | 'team' | 'integrations' | 'review' | 'success';

export type OnboardingStepRoute =
  | '/onboarding/company'
  | '/onboarding/fleet'
  | '/onboarding/voice-ai'
  | '/onboarding/team'
  | '/onboarding/integrations'
  | '/onboarding/review'
  | '/onboarding/success';

export type IndustryType =
  | 'Fleet operator'
  | 'Transportation company'
  | 'Freight and cargo'
  | 'Warehouse operations'
  | 'Last-mile delivery'
  | 'Cold-chain logistics'
  | 'Third-party logistics'
  | 'Other';

export type FleetOwnershipType = 'Company-owned fleet' | 'Third-party fleet' | 'Mixed fleet';

export type VehicleCategory =
  | 'Mini trucks'
  | 'Light commercial vehicles'
  | 'Heavy trucks'
  | 'Trailers'
  | 'Containers'
  | 'Refrigerated vehicles'
  | 'Delivery vans'
  | 'Other';

export type VoiceLanguage = 'English' | 'Tamil' | 'Hindi' | 'Kannada';

export type VoiceUseCase =
  | 'Driver check-ins'
  | 'Vehicle breakdown reporting'
  | 'Shipment delay management'
  | 'Customer ETA updates'
  | 'Warehouse coordination'
  | 'Delivery confirmation'
  | 'Incident escalation'
  | 'Freight booking assistance';

export type CommunicationChannel =
  'Inbound calls' | 'Outbound calls' | 'Browser-based voice conversations';

export type TeamRole =
  | 'Organization Admin'
  | 'Operations Manager'
  | 'Fleet Manager'
  | 'Dispatcher'
  | 'Analyst'
  | 'Viewer';

export interface CompanyProfileData {
  companyName: string;
  workspaceName: string;
  workspaceSlug: string;
  industryType: IndustryType;
  website: string;
  businessEmail: string;
  businessPhone: string;
  country: string;
  state: string;
  city: string;
  timeZone: string;
  companySize: string;
}

export interface FleetConfigurationData {
  vehicleCount: number;
  driverCount: number;
  monthlyShipments: number;
  operationalRegions: string[];
  ownershipType: FleetOwnershipType;
  vehicleCategories: VehicleCategory[];
}

export interface VoicePreferencesData {
  languages: VoiceLanguage[];
  defaultLanguage: VoiceLanguage;
  useCases: VoiceUseCase[];
  communicationChannels: CommunicationChannel[];
  escalationPreference: string;
  operatingHours: string;
  requireSensitiveApproval: boolean;
  recordingConsent: string;
}

export interface TeamInvitation {
  id: string;
  email: string;
  fullName: string;
  role: TeamRole;
}

export interface OnboardingDraftSnapshot {
  currentStep: OnboardingStepId;
  completedSteps: OnboardingStepId[];
  companyProfile: Partial<CompanyProfileData>;
  fleetConfig: FleetConfigurationData;
  voicePreferences: VoicePreferencesData;
  teamInvitations: TeamInvitation[];
  selectedIntegrations: string[];
  isCompleted: boolean;
  emailVerified: boolean;
}

export interface StepDefinition {
  id: OnboardingStepId;
  number: string;
  title: string;
  description: string;
  route: OnboardingStepRoute;
  required: boolean;
}
