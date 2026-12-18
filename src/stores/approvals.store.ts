import { create } from 'zustand';
import { INITIAL_APPROVAL_REQUESTS } from '@/data/approvals.mock';
import {
  executeApprovedApprovalSimulation,
  validateApprovalDecision,
} from '@/services/mockApproval.service';
import type { ApprovalDecision, ApprovalRequest } from '@/types/approval.types';
import type { OrganizationRole } from '@/types/workspace.types';
import { useAuditStore } from './audit.store';
import { useDashboardStore } from './dashboard.store';
import { useIncidentsStore } from './incidents.store';
import { useOrganizationStore } from './organization.store';

function cloneApprovals(): ApprovalRequest[] {
  return INITIAL_APPROVAL_REQUESTS.map((r) => ({
    ...r,
    supportingRecords: [...r.supportingRecords],
    allowedApproverRoles: [...r.allowedApproverRoles],
    risksAndDependencies: [...r.risksAndDependencies],
    decisions: r.decisions.map((d) => ({ ...d })),
    executionRecord: { ...r.executionRecord },
  }));
}

export interface ApprovalsStoreState {
  requests: ApprovalRequest[];
  lastUpdatedLabel: string;

  createApprovalRequest: (
    workspaceId: string,
    draft: Omit<ApprovalRequest, 'id' | 'workspaceId' | 'status' | 'decisions' | 'executionRecord'>,
  ) => ApprovalRequest;

  decideApproval: (params: {
    approvalId: string;
    action: 'Approved' | 'Rejected' | 'Revision requested';
    decidedBy: string;
    role: OrganizationRole;
    reasonOrNote: string;
  }) => { ok: boolean; error?: string };

  reassignApproval: (
    approvalId: string,
    newApprover: string,
    decidedBy: string,
    role: OrganizationRole,
  ) => void;

  expireApproval: (approvalId: string) => void;

  executeApprovedAction: (
    approvalId: string,
    actorName: string,
    simulateFailure?: boolean,
  ) => { ok: boolean; outcomeMessage: string };

  resetApprovalsStore: () => void;
}

export const useApprovalsStore = create<ApprovalsStoreState>((set, get) => ({
  requests: cloneApprovals(),
  lastUpdatedLabel: 'Seeded approval queue',

  createApprovalRequest: (workspaceId, draft) => {
    const id = `APR-${Math.floor(310 + Math.random() * 680)}`;
    const req: ApprovalRequest = {
      ...draft,
      id,
      workspaceId,
      status: 'Pending',
      decisions: [],
      executionRecord: {
        executionId: `EXE-${id.slice(4)}`,
        status: 'Not started',
        executedAt: null,
        outcomeMessage: 'Awaiting authorized human sign-off.',
      },
    };
    set((state) => ({
      requests: [req, ...state.requests],
      lastUpdatedLabel: `Queued approval ${id}`,
    }));
    return req;
  },

  decideApproval: ({ approvalId, action, decidedBy, role, reasonOrNote }) => {
    const target = get().requests.find((r) => r.id === approvalId);
    if (!target) return { ok: false, error: 'Approval request not found.' };

    const activePolicy = useOrganizationStore
      .getState()
      .approvalPolicies.find((p) => p.workspaceId === target.workspaceId && p.status === 'Active');

    const validation = validateApprovalDecision({
      action,
      role,
      request: target,
      reasonOrNote,
      decidedBy,
      disallowSelfApproval: activePolicy ? activePolicy.disallowSelfApproval : true,
    });
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    const decisionRecord: ApprovalDecision = {
      id: `dec-${approvalId}-${Date.now()}`,
      approvalId,
      decision: action,
      decidedBy,
      deciderRole: role,
      timestamp: 'Just now (Simulated)',
      reasonOrNote: reasonOrNote.trim(),
    };

    set((state) => ({
      requests: state.requests.map((req) =>
        req.id === approvalId
          ? {
              ...req,
              status: action,
              decisions: [...req.decisions, decisionRecord],
              executionRecord:
                action === 'Approved'
                  ? {
                      ...req.executionRecord,
                      outcomeMessage:
                        'Human approval recorded; action execution remains unexecuted until confirmed step runs.',
                    }
                  : {
                      ...req.executionRecord,
                      outcomeMessage: `Action ${action.toLowerCase()} by ${decidedBy}; execution blocked.`,
                    },
            }
          : req,
      ),
      lastUpdatedLabel: `${approvalId} marked ${action}`,
    }));

    // Synchronize related Recovery Plan actions & Incident timeline
    const incStore = useIncidentsStore.getState();
    incStore.syncActionStatusOnApproval(approvalId, action);
    incStore.appendTimelineEvent({
      incidentId: target.relatedIncidentId,
      timestamp: 'Just now (Simulated)',
      eventType: `Approval ${approvalId} ${action}`,
      actor: decidedBy,
      source: 'Approval Center',
      description: `${action} by ${decidedBy} (${role}): ${reasonOrNote.trim()}`,
      previousStatus: null,
      updatedStatus: action === 'Approved' ? 'Recovery in progress' : null,
      actionOutcome: action === 'Approved' ? 'Approved' : 'Failed',
      relatedToolExecutionId: null,
      relatedApprovalId: approvalId,
    });

    if (action === 'Approved' || action === 'Rejected') {
      const hasMatch = useDashboardStore
        .getState()
        .approvals.some((item) => item.id === approvalId);
      if (hasMatch) {
        useDashboardStore.getState().decideApproval(approvalId, action, decidedBy);
      }
    }

    useAuditStore.getState().recordAuditEvent({
      workspaceId: target.workspaceId,
      organizationId: `ORG-${target.workspaceId.toUpperCase()}`,
      actorId: decidedBy,
      actorType: 'Human user',
      actorDisplayName: decidedBy,
      actorRole: role,
      eventCategory: 'Approvals',
      actionType: `approval.${action.toLowerCase().replace(/\s+/g, '_')}`,
      moduleLabel: 'Approval Center',
      targetEntityType: 'Approval',
      targetEntityId: approvalId,
      targetRoute: `/app/approvals/${approvalId}`,
      region: target.region,
      eventSource: 'Approval Center UI',
      outcome: 'Succeeded',
      severity: action === 'Rejected' ? 'High' : 'Medium',
      previousValueSummary: `Status: ${target.status}`,
      updatedValueSummary: `Approval ${action} (execution requires confirmed step)`,
      correlationId: `CORR-${target.relatedIncidentId}`,
      correlatedStage: action === 'Approved' ? 'Approved' : 'Recorded',
      relatedApprovalId: approvalId,
      rawMetadata: { reasonOrNote },
      idempotencyKey: `idem-apr-${decisionRecord.id}`,
    });

    return { ok: true };
  },

  reassignApproval: (approvalId, newApprover, decidedBy, role) => {
    set((state) => ({
      requests: state.requests.map((req) =>
        req.id === approvalId
          ? {
              ...req,
              assignedApprover: newApprover,
              decisions: [
                ...req.decisions,
                {
                  id: `dec-reas-${Date.now()}`,
                  approvalId,
                  decision: 'Reassigned',
                  decidedBy,
                  deciderRole: role,
                  timestamp: 'Just now (Simulated)',
                  reasonOrNote: `Reassigned reviewer to ${newApprover}.`,
                },
              ],
            }
          : req,
      ),
    }));
  },

  expireApproval: (approvalId) => {
    const req = get().requests.find((r) => r.id === approvalId);
    set((state) => ({
      requests: state.requests.map((item) =>
        item.id === approvalId && item.status === 'Pending'
          ? {
              ...item,
              status: 'Expired',
              remainingMinutesToDeadline: 0,
              executionRecord: {
                ...item.executionRecord,
                status: 'Failed (Simulated)',
                outcomeMessage: 'Approval deadline expired before human review.',
              },
            }
          : item,
      ),
    }));
    if (req) {
      useIncidentsStore.getState().createEscalation(req.workspaceId, {
        incidentId: req.relatedIncidentId,
        incidentTitle: req.title,
        reason: 'Approval timeout',
        ownerName: req.assignedApprover,
        ownerRole: 'Dispatcher',
        escalatedToRole: 'Fleet Manager',
        reviewDeadlineTimestamp: 'Immediate Review (Timeout)',
        note: `Approval ${req.id} exceeded deadline and expired automatically (Simulated).`,
      });
    }
  },

  executeApprovedAction: (approvalId, actorName, simulateFailure = false) => {
    const req = get().requests.find((r) => r.id === approvalId);
    if (!req) return { ok: false, outcomeMessage: 'Approval request not found.' };

    const result = executeApprovedApprovalSimulation(req, simulateFailure);
    set((state) => ({
      requests: state.requests.map((item) =>
        item.id === approvalId ? { ...item, executionRecord: result.executionRecord } : item,
      ),
      lastUpdatedLabel: `${approvalId} execution ${result.ok ? 'completed' : 'failed'} (Simulated)`,
    }));

    useIncidentsStore.getState().appendTimelineEvent({
      incidentId: req.relatedIncidentId,
      timestamp: 'Just now (Simulated)',
      eventType: result.ok
        ? 'Approved action executed (Simulated)'
        : 'Approved action execution failed (Simulated)',
      actor: actorName,
      source: 'Operator Action',
      description: result.executionRecord.outcomeMessage,
      previousStatus: null,
      updatedStatus: result.ok ? 'Recovery in progress' : 'Escalated',
      actionOutcome: result.ok ? 'Completed' : 'Failed',
      relatedToolExecutionId: result.executionRecord.executionId,
      relatedApprovalId: approvalId,
    });

    return { ok: result.ok, outcomeMessage: result.executionRecord.outcomeMessage };
  },

  resetApprovalsStore: () =>
    set({
      requests: cloneApprovals(),
      lastUpdatedLabel: 'Seeded approval queue',
    }),
}));
