import type { AuthenticationMethod } from './integration.types';

export type MCPTransportType =
  | 'Streamable HTTP (Planned)'
  | 'Local stdio preview (Planned)'
  | 'Legacy HTTP + SSE preview (Planned)';

export interface MCPTool {
  id: string;
  serverId: string;
  name: string;
  description: string;
  inputSchemaJson: string;
  expectedOutputSchemaJson: string;
  sampleInputJson: string;
  sampleOutputJson: string;
  permissionRequirements: string[];
  riskClassification: 'Low (Read-Only)' | 'Medium (Draft Action)' | 'High (Approval Mandatory)';
  requiresApproval: boolean;
  enabled: boolean;
  reviewedByHuman: boolean;
}

export interface MCPResource {
  id: string;
  serverId: string;
  name: string;
  uriPlaceholder: string;
  description: string;
  mimeType: string;
  accessPreference: 'Read-Only Preview' | 'Workspace Scoped';
  examplePreviewText: string;
}

export interface MCPPrompt {
  id: string;
  serverId: string;
  name: string;
  description: string;
  requiredArgs: string[];
  optionalArgs: string[];
  examplePromptPreview: string;
  untrustedExternalNotice: string;
}

export interface MCPServer {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  endpointPlaceholder: string;
  transport: MCPTransportType;
  authPreference: AuthenticationMethod;
  connectionTimeoutMs: number;
  requestTimeoutMs: number;
  maxRetries: number;
  status: 'Simulated connected' | 'Paused' | 'Planned preview';
  capabilitiesEnabled: {
    tools: boolean;
    resources: boolean;
    prompts: boolean;
  };
  connectedAgentIds: string[];
  connectedWorkflowIds: string[];
  tools: MCPTool[];
  resources: MCPResource[];
  prompts: MCPPrompt[];
  lastDiscoveredAt: string;
}

export interface MCPToolExecution {
  id: string;
  workspaceId: string;
  serverId: string;
  toolName: string;
  argumentsJson: string;
  status: 'Completed (Sim)' | 'Awaiting approval' | 'Blocked Permission' | 'Failed (Sim)';
  durationMs: number;
  outputJson: string;
  errorMessage?: string;
  linkedApprovalId?: string;
  executedAt: string;
}
