import type { BusinessToolId } from './agentTool.types';
import type { OperationalRegion } from './fleet.types';
import type { VoiceLanguage } from './onboarding.types';

export type WorkflowNodeCategory =
  | 'Triggers'
  | 'Voice AI'
  | 'AI Intelligence'
  | 'Business Tools'
  | 'Logic and Conditions'
  | 'Human Approvals'
  | 'Communications'
  | 'Data Operations'
  | 'Flow Control'
  | 'Integrations';

export type WorkflowNodeKind =
  | 'trigger'
  | 'voiceAgent'
  | 'aiIntelligence'
  | 'businessTool'
  | 'condition'
  | 'approval'
  | 'notification'
  | 'delay'
  | 'end';

export type WorkflowTriggerType =
  | 'Manual Trigger'
  | 'Incoming Voice Call'
  | 'Driver Check-in Completed'
  | 'Shipment Created'
  | 'Shipment Status Changed'
  | 'Shipment Delayed'
  | 'Vehicle Breakdown Reported'
  | 'Incident Created'
  | 'Geofence Entry'
  | 'Geofence Exit'
  | 'Warehouse Arrival'
  | 'Scheduled Trigger'
  | 'Webhook Trigger'
  | 'Document Expiry'
  | 'Approval Completed';

export type WorkflowConditionOperator =
  | 'Equals'
  | 'Not equals'
  | 'Greater than'
  | 'Less than'
  | 'Contains'
  | 'Is empty'
  | 'Is not empty'
  | 'Boolean true'
  | 'Boolean false';

export interface WorkflowCondition {
  id: string;
  fieldPath: string;
  operator: WorkflowConditionOperator;
  expectedValue: string;
  branchLabel: string;
}

export type WorkflowVariableType = 'String' | 'Number' | 'Boolean' | 'Date' | 'Object' | 'Array';

export interface WorkflowVariable {
  path: string;
  label: string;
  valueType: WorkflowVariableType;
  sampleValue: string;
}

export interface InputMapping {
  id: string;
  targetField: string;
  sourceExpression: string;
  valueType: WorkflowVariableType;
  defaultValue: string;
}

export type AIIntelligenceOperation =
  | 'Classify Incident'
  | 'Analyze Conversation'
  | 'Extract Structured Information'
  | 'Summarize Operational Context'
  | 'Assess Shipment Delay Risk'
  | 'Prepare Recovery Options'
  | 'Recommend Next Action'
  | 'Identify Missing Information'
  | 'Knowledge Base Lookup';

export type NotificationChannelType =
  | 'In-app notification'
  | 'Email'
  | 'SMS'
  | 'WhatsApp'
  | 'Slack'
  | 'Dispatcher notification'
  | 'Customer ETA update';

export type FlowControlMode =
  | 'Delay'
  | 'Wait for Event'
  | 'Retry'
  | 'Timeout'
  | 'Error Handler'
  | 'Stop Workflow'
  | 'End Workflow'
  | 'Sub-workflow preview';

export interface NodeConfiguration {
  // Trigger configuration
  triggerType?: WorkflowTriggerType;
  eventFilter?: string;
  relatedEntityHint?: string;
  region?: OperationalRegion;
  schedulePreference?: string;
  samplePayloadJson?: string;

  // Voice Agent node configuration
  voiceAgentId?: string;
  voiceAgentName?: string;
  conversationPurpose?: string;
  language?: VoiceLanguage;
  timeoutSeconds?: number;
  escalateOnTimeout?: boolean;

  // AI Intelligence & Knowledge Base configuration
  aiOperation?: AIIntelligenceOperation;
  objective?: string;
  modelPlaceholder?: string;
  instructions?: string;
  confidenceThreshold?: number;
  requireHumanReview?: boolean;
  kbId?: string;
  kbQueryExpression?: string;
  kbCategoryFilter?: string;
  kbLanguageFilter?: VoiceLanguage | 'All';
  kbTopK?: number;
  kbRequireCitations?: boolean;
  kbMissingBehavior?:
    'Route to fallback branch' | 'Flag insufficient knowledge' | 'Escalate to dispatcher';
  simulateKbFailure?: boolean;

  // Business Tool configuration
  toolId?: BusinessToolId;
  simulateToolFailure?: boolean;

  // Logic & Condition configuration
  logicSubtype?: 'If/Else' | 'Switch' | 'Filter' | 'Merge' | 'Parallel Branch' | 'Data Validation';
  conditions?: WorkflowCondition[];

  // Human Approval configuration
  approvalTitle?: string;
  requestedAction?: string;
  approverRole?: string;
  assignedApprover?: string;
  businessJustification?: string;
  estimatedCostInr?: number;
  operationalImpact?: string;
  approvalTimeoutMinutes?: number;
  rejectionBehavior?: 'Escalate incident' | 'Stop workflow' | 'Route to fallback branch';
  timeoutBehavior?: 'Escalate SLA breach' | 'Mark expired and halt';
  requiresMandatoryApproval?: boolean;

  // Notification configuration
  channel?: NotificationChannelType;
  recipientType?: 'Dispatcher' | 'Customer' | 'Driver' | 'Warehouse Coordinator';
  recipientPlaceholder?: string;
  messageTemplate?: string;
  priority?: 'Critical' | 'High' | 'Normal';

  // Flow Control / End / Delay configuration
  flowMode?: FlowControlMode;
  waitDurationSeconds?: number;
  maxRetries?: number;
  retryIntervalSeconds?: number;
  backoffStrategy?: 'Fixed' | 'Exponential';
  subWorkflowId?: string;
  endOutcome?: 'Completed' | 'Escalated' | 'Cancelled';

  // Common configuration & Integration Studio bindings
  continueOnFail?: boolean;
  inputMappings?: InputMapping[];
  notes?: string;
  integrationConnectionId?: string;
  integrationActionName?: string;
  mcpServerId?: string;
  mcpToolName?: string;
  webhookId?: string;
  apiConnectorId?: string;
  apiMethod?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  apiEndpointPath?: string;
}

export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  subtitle: string;
  category: WorkflowNodeCategory;
  nodeKind: WorkflowNodeKind;
  config: NodeConfiguration;
  requiredPermissions?: string[];
  outputPreviewJson: string;
}

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeKind;
  position: { x: number; y: number };
  data: WorkflowNodeData;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
  animated?: boolean;
}

export interface NodeCatalogItem {
  id: string;
  name: string;
  category: WorkflowNodeCategory;
  nodeKind: WorkflowNodeKind;
  description: string;
  inputRequirements: string[];
  outputStructure: string[];
  configRequirements: string[];
  defaultConfig: NodeConfiguration;
  defaultOutputJson: string;
  requiredPermissions?: string[];
}
