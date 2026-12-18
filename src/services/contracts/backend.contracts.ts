import type { ApprovalDecision, ApprovalRequest } from '@/types/approval.types';
import type { AuditEvent, AuditReviewNote } from '@/types/audit.types';
import type { VoiceConversationRecord } from '@/types/conversation.types';
import type { Vehicle } from '@/types/fleet.types';
import type { Incident } from '@/types/incident.types';
import type { FeatureFlag, PlatformOrganization } from '@/types/superAdmin.types';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import type { Workflow } from '@/types/workflow.types';
import type { WorkflowExecution } from '@/types/workflowExecution.types';

/**
 * Shared TypeScript contracts defining future Phase 2 FastAPI / REST boundaries.
 * Zero HTTP clients or API calls execute in Phase 1.
 */
export interface ApiPaginationParams {
  page: number;
  pageSize: number;
  search?: string;
}

export interface PaginatedResult<T> {
  items: ReadonlyArray<T>;
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthServiceContract {
  getCurrentSession(): Promise<{
    userId: string;
    workspaceId: string;
    role: string;
  } | null>;
  signOut(): Promise<void>;
}

export interface FleetServiceContract {
  listVehicles(workspaceId: string, params: ApiPaginationParams): Promise<PaginatedResult<Vehicle>>;
  getVehicle(workspaceId: string, vehicleId: string): Promise<Vehicle | null>;
}

export interface VoiceAgentServiceContract {
  listAgents(workspaceId: string): Promise<ReadonlyArray<VoiceAgent>>;
  getAgent(workspaceId: string, agentId: string): Promise<VoiceAgent | null>;
}

export interface ConversationServiceContract {
  listConversations(
    workspaceId: string,
    params: ApiPaginationParams,
  ): Promise<PaginatedResult<VoiceConversationRecord>>;
  getConversation(
    workspaceId: string,
    conversationId: string,
  ): Promise<VoiceConversationRecord | null>;
}

export interface IncidentServiceContract {
  listIncidents(
    workspaceId: string,
    params: ApiPaginationParams,
  ): Promise<PaginatedResult<Incident>>;
  getIncident(workspaceId: string, incidentId: string): Promise<Incident | null>;
}

export interface ApprovalServiceContract {
  listRequests(workspaceId: string): Promise<ReadonlyArray<ApprovalRequest>>;
  submitDecision(params: {
    workspaceId: string;
    approvalId: string;
    decision: ApprovalDecision['decision'];
    reasonOrNote: string;
    idempotencyKey: string;
  }): Promise<ApprovalRequest>;
}

export interface WorkflowServiceContract {
  listWorkflows(workspaceId: string): Promise<ReadonlyArray<Workflow>>;
  listExecutions(
    workspaceId: string,
    workflowId: string,
  ): Promise<ReadonlyArray<WorkflowExecution>>;
}

export interface AuditServiceContract {
  listAuditEvents(
    workspaceId: string,
    params: ApiPaginationParams,
  ): Promise<PaginatedResult<AuditEvent>>;
  appendReviewNote(params: {
    workspaceId: string;
    eventId: string;
    note: string;
  }): Promise<AuditReviewNote>;
}

export interface SuperAdminServiceContract {
  listOrganizations(params: ApiPaginationParams): Promise<PaginatedResult<PlatformOrganization>>;
  suspendOrganization(orgId: string, reason: string, idempotencyKey: string): Promise<void>;
  listFeatureFlags(): Promise<ReadonlyArray<FeatureFlag>>;
}
