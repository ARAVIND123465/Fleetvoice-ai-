import type { VoiceLanguage } from './onboarding.types';

export type IntegrationCategory =
  | 'Transportation Management Systems'
  | 'Fleet Management'
  | 'GPS and Telematics'
  | 'ERP'
  | 'CRM'
  | 'Communication'
  | 'Productivity'
  | 'Voice AI'
  | 'LLM Providers'
  | 'Cloud Storage'
  | 'Developer Tools'
  | 'REST APIs'
  | 'Webhooks'
  | 'MCP Servers';

export type AuthenticationMethod =
  'API Key' | 'Bearer Token' | 'OAuth 2.0' | 'Basic Authentication' | 'Custom Header' | 'None';

export type IntegrationAvailability = 'Simulated Ready' | 'Planned Connector' | 'Custom Builder';

export type ConnectionStatus =
  | 'Not configured'
  | 'Configuring'
  | 'Simulated connected'
  | 'Simulated degraded'
  | 'Simulated disconnected'
  | 'Configuration error'
  | 'Paused';

export type HealthState =
  'Healthy' | 'Degraded' | 'Unavailable' | 'Configuration required' | 'Paused' | 'Unknown';

export type SyncMode = 'Manual' | 'Scheduled' | 'Event-driven' | 'On-demand';

export type SyncTargetEntity =
  | 'Shipments'
  | 'Vehicles'
  | 'Drivers'
  | 'Customers'
  | 'Warehouses'
  | 'Location records'
  | 'Incident records'
  | 'Knowledge documents';

export type IntegrationCapability =
  | 'Read operational records'
  | 'Write status updates (Approval Gated)'
  | 'Event webhooks (Simulated)'
  | 'MCP tool discovery'
  | 'Telemetry stream preview'
  | 'Multilingual notifications (Simulated)'
  | 'Document source sync preview';

export interface PermissionScope {
  id: string;
  key: string;
  label: string;
  accessLevel: 'Read' | 'Write' | 'Approval Required';
  description: string;
}

export interface AuthenticationConfiguration {
  method: AuthenticationMethod;
  headerOrParamName: string;
  placeholderMask: string;
  storageNotice: 'Planned Backend Vault Encryption (Never stored in browser)';
  rotationIntervalDays: number;
  authorizationStatus: 'Simulated Authorized' | 'Planned Backend Setup' | 'No Auth Required';
  oauthScopes: string[];
}

export interface Integration {
  id: string;
  name: string;
  shortTag: string;
  category: IntegrationCategory;
  providerKind?:
    | 'Logistics'
    | 'GPS'
    | 'ERP/CRM'
    | 'Communication'
    | 'Productivity'
    | 'Voice Infrastructure'
    | 'Speech-to-Text'
    | 'Text-to-Speech'
    | 'LLM Provider'
    | 'Developer';
  description: string;
  availability: IntegrationAvailability;
  featured: boolean;
  supportedCapabilities: IntegrationCapability[];
  plannedActions: string[];
  defaultAuthMethod: AuthenticationMethod;
  requiredScopes: PermissionScope[];
  supportedMockTools: string[];
  sampleSchemaJson: string;
  limitationsNote: string;
  supportedLanguages?: VoiceLanguage[];
  regionPreference?: string;
}

export interface DataMapping {
  id: string;
  connectionId: string;
  sourceField: string;
  destinationField: string;
  valueType: 'string' | 'number' | 'boolean' | 'iso-date';
  required: boolean;
  defaultValue: string;
  dateFormatPreference: string;
  enumMapNote?: string;
}

export interface SynchronizationConfiguration {
  mode: SyncMode;
  targetEntity: SyncTargetEntity;
  direction: 'Inbound Preview' | 'Outbound Draft' | 'Bidirectional (Simulated)';
  intervalMinutes: number;
  conflictResolution:
    | 'Manual review before overwrite'
    | 'Source timestamp preview'
    | 'Keep verified workspace record';
  duplicateHandling: 'Skip duplicates' | 'Flag for dispatcher review';
  lastSimulatedSync: string;
  nextSyncPreview: string;
}

export interface SynchronizationJob {
  id: string;
  workspaceId: string;
  connectionId: string;
  targetEntity: SyncTargetEntity;
  previewChangesCount: number;
  conflictsDetectedCount: number;
  appliedWithoutApproval: false;
  status: 'Preview Ready' | 'Succeeded (Sim)' | 'Partial Warning' | 'Failed (Sim)';
  executedAt: string;
  summary: string;
}

export interface IntegrationHealth {
  state: HealthState;
  lastHealthCheck: string;
  simulatedLatencyMs: number;
  successRatePct: number;
  failureRatePct: number;
  recentErrorCount: number;
  warnings: string[];
}

export interface IntegrationConnection {
  id: string;
  workspaceId: string;
  integrationId: string;
  integrationName: string;
  connectionName: string;
  category: IntegrationCategory;
  environment: 'Development (Sim)' | 'Staging (Sim)' | 'Production Preview';
  status: ConnectionStatus;
  owner: string;
  allowedRoles: string[];
  connectedAgentIds: string[];
  connectedWorkflowIds: string[];
  connectedKnowledgeBaseIds: string[];
  allowedToolIds: string[];
  readOnlyMode: boolean;
  requireApprovalForWrites: boolean;
  timeoutMs: number;
  maxRetries: number;
  authConfig: AuthenticationConfiguration;
  dataMappings: DataMapping[];
  syncConfig: SynchronizationConfiguration;
  health: IntegrationHealth;
  lastModified: string;
}

export interface IntegrationLog {
  id: string;
  workspaceId: string;
  integrationId: string;
  connectionId: string;
  connectionName: string;
  operationType: 'REST Call' | 'Webhook' | 'MCP Tool' | 'Health Check' | 'Sync Preview';
  relatedEntity: string;
  relatedWorkflowExecutionId?: string;
  relatedToolExecutionId?: string;
  timestamp: string;
  durationMs: number;
  responseStatus: number;
  retryCount: number;
  status: 'Succeeded' | 'Failed' | 'Awaiting Approval' | 'Degraded';
  sanitizedRequestJson: string;
  sanitizedResponseJson: string;
  errorDetail?: string;
}
