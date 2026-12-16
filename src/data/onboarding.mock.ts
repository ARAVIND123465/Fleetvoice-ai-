import type {
  CommunicationChannel,
  FleetOwnershipType,
  IndustryType,
  StepDefinition,
  TeamRole,
  VehicleCategory,
  VoiceLanguage,
  VoiceUseCase,
} from '@/types/onboarding.types';

export const ONBOARDING_STEPS: ReadonlyArray<StepDefinition> = [
  {
    id: 'company',
    number: '01',
    title: 'Company Profile',
    description: 'Set up your organization identity, region and workspace URL.',
    route: '/onboarding/company',
    required: true,
  },
  {
    id: 'fleet',
    number: '02',
    title: 'Fleet Configuration',
    description: 'Define fleet size, ownership structure and vehicle mix.',
    route: '/onboarding/fleet',
    required: true,
  },
  {
    id: 'voice-ai',
    number: '03',
    title: 'Voice AI Preferences',
    description: 'Select call languages, use cases and human approval rules.',
    route: '/onboarding/voice-ai',
    required: true,
  },
  {
    id: 'team',
    number: '04',
    title: 'Team Setup',
    description: 'Prepare simulated invitations for dispatchers and managers.',
    route: '/onboarding/team',
    required: false,
  },
  {
    id: 'integrations',
    number: '05',
    title: 'Integrations',
    description: 'Mark TMS, telematics or webhook connectors for later setup.',
    route: '/onboarding/integrations',
    required: false,
  },
  {
    id: 'review',
    number: '06',
    title: 'Review & Launch',
    description: 'Inspect your workspace configuration and simulate launch.',
    route: '/onboarding/review',
    required: true,
  },
];

export const INDUSTRY_OPTIONS: ReadonlyArray<IndustryType> = [
  'Fleet operator',
  'Transportation company',
  'Freight and cargo',
  'Warehouse operations',
  'Last-mile delivery',
  'Cold-chain logistics',
  'Third-party logistics',
  'Other',
];

export const COUNTRY_OPTIONS: ReadonlyArray<string> = [
  'India',
  'United States',
  'United Kingdom',
  'Singapore',
  'United Arab Emirates',
  'Germany',
];

export const TIMEZONE_OPTIONS: ReadonlyArray<string> = [
  'Asia/Kolkata (IST, UTC+05:30)',
  'Asia/Singapore (SGT, UTC+08:00)',
  'Asia/Dubai (GST, UTC+04:00)',
  'Europe/London (GMT/BST)',
  'America/New_York (ET)',
  'America/Chicago (CT)',
];

export const COMPANY_SIZE_OPTIONS: ReadonlyArray<string> = [
  '1–10 employees',
  '11–50 employees',
  '51–200 employees',
  '201–500 employees',
  '500+ employees',
];

export const OWNERSHIP_OPTIONS: ReadonlyArray<{
  value: FleetOwnershipType;
  description: string;
}> = [
  {
    value: 'Company-owned fleet',
    description: 'Vehicles and drivers managed directly under your organization.',
  },
  {
    value: 'Third-party fleet',
    description: 'Contracted carrier partners and external owner-operators.',
  },
  {
    value: 'Mixed fleet',
    description: 'Combination of company vehicles and contracted carriers.',
  },
];

export const VEHICLE_CATEGORY_OPTIONS: ReadonlyArray<VehicleCategory> = [
  'Mini trucks',
  'Light commercial vehicles',
  'Heavy trucks',
  'Trailers',
  'Containers',
  'Refrigerated vehicles',
  'Delivery vans',
  'Other',
];

export const OPERATIONAL_REGION_OPTIONS: ReadonlyArray<string> = [
  'South India',
  'West India',
  'North India',
  'East India',
  'Pan-India Corridors',
  'Cross-Border / International',
];

export const VOICE_LANGUAGE_OPTIONS: ReadonlyArray<{
  value: VoiceLanguage;
  nativeLabel: string;
  regionNote: string;
}> = [
  { value: 'English', nativeLabel: 'English', regionNote: 'Dispatch, customers & national hubs' },
  { value: 'Tamil', nativeLabel: 'தமிழ்', regionNote: 'Drivers & hubs across Tamil Nadu' },
  { value: 'Hindi', nativeLabel: 'हिन्दी', regionNote: 'National highway corridors & hubs' },
  { value: 'Kannada', nativeLabel: 'ಕನ್ನಡ', regionNote: 'Drivers & hubs across Karnataka' },
];

export const VOICE_USE_CASE_OPTIONS: ReadonlyArray<{
  value: VoiceUseCase;
  summary: string;
}> = [
  { value: 'Driver check-ins', summary: 'Scheduled route, fuel and rest verification calls.' },
  {
    value: 'Vehicle breakdown reporting',
    summary: 'Hands-free roadside fault capture and depot alerts.',
  },
  {
    value: 'Shipment delay management',
    summary: 'Confirm road delays and trigger downstream updates.',
  },
  {
    value: 'Customer ETA updates',
    summary: 'Proactive outbound arrival window notifications.',
  },
  {
    value: 'Warehouse coordination',
    summary: 'Confirm late dock arrivals and rebook unloading bays.',
  },
  {
    value: 'Delivery confirmation',
    summary: 'Verify dock access or reschedule closed-gate stops.',
  },
  {
    value: 'Incident escalation',
    summary: 'Route high-risk exceptions to duty dispatchers.',
  },
  {
    value: 'Freight booking assistance',
    summary: 'Capture load availability and pickup window confirmations.',
  },
];

export const COMMUNICATION_CHANNEL_OPTIONS: ReadonlyArray<CommunicationChannel> = [
  'Inbound calls',
  'Outbound calls',
  'Browser-based voice conversations',
];

export const ESCALATION_PREFERENCE_OPTIONS: ReadonlyArray<string> = [
  'Escalate exceptions exceeding 45-minute delay or cost impact',
  'Always require dispatcher approval for vehicle swaps',
  'Auto-update routine ETAs; escalate only unanswered calls',
];

export const OPERATING_HOURS_OPTIONS: ReadonlyArray<string> = [
  '24/7 Continuous Operations',
  'Extended Dispatch (06:00 – 22:00)',
  'Standard Business Hours (08:00 – 19:00)',
];

export const RECORDING_CONSENT_OPTIONS: ReadonlyArray<string> = [
  'Play automated recording notice at call start',
  'Prompt consent in caller language before logging',
  'Summary-only mode (simulated transcript retention)',
];

export const TEAM_ROLE_OPTIONS: ReadonlyArray<{
  value: TeamRole;
  description: string;
}> = [
  {
    value: 'Organization Admin',
    description: 'Manages workspace settings, integrations and team roles.',
  },
  {
    value: 'Operations Manager',
    description: 'Oversees exception policies, approvals and SLA metrics.',
  },
  {
    value: 'Fleet Manager',
    description: 'Configures vehicle profiles, depots and driver check-ins.',
  },
  {
    value: 'Dispatcher',
    description: 'Handles live escalations, incident approvals and ETAs.',
  },
  {
    value: 'Analyst',
    description: 'Reviews call summaries, delay trends and operational reports.',
  },
  {
    value: 'Viewer',
    description: 'Read-only access to call timelines and shipment status.',
  },
];

export const RESERVED_WORKSPACE_SLUGS: ReadonlyArray<string> = [
  'admin',
  'api',
  'app',
  'fleetvoice',
  'support',
  'test',
  'www',
];

export const WORKSPACE_CREATION_STAGES: ReadonlyArray<string> = [
  'Preparing workspace',
  'Configuring fleet preferences',
  'Preparing voice agent settings',
  'Preparing team permissions',
  'Finalizing workspace',
];
