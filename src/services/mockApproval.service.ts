import type { ApprovalExecutionRecord, ApprovalRequest } from '@/types/approval.types';
import type { OrganizationRole } from '@/types/workspace.types';

export function canRoleDecideApproval(
  role: OrganizationRole,
  request: ApprovalRequest,
): { authorized: boolean; reason?: string } {
  if (role === 'Analyst' || role === 'Viewer') {
    return {
      authorized: false,
      reason: `${role} accounts have read-only access and cannot authorize or reject operational approvals (demo control).`,
    };
  }

  if (!request.allowedApproverRoles.includes(role)) {
    return {
      authorized: false,
      reason: `${request.id} (${request.category}) requires one of: ${request.allowedApproverRoles.join(', ')}. Current mock role is ${role}.`,
    };
  }

  return { authorized: true };
}

export function validateApprovalDecision(params: {
  action: 'Approved' | 'Rejected' | 'Revision requested';
  role: OrganizationRole;
  request: ApprovalRequest;
  reasonOrNote: string;
  decidedBy?: string;
  disallowSelfApproval?: boolean;
}): { valid: boolean; error?: string } {
  const roleCheck = canRoleDecideApproval(params.role, params.request);
  if (!roleCheck.authorized) {
    return { valid: false, error: roleCheck.reason };
  }

  if (
    params.disallowSelfApproval &&
    params.action === 'Approved' &&
    params.decidedBy &&
    params.request.requestedBy.trim().toLowerCase() === params.decidedBy.trim().toLowerCase()
  ) {
    return {
      valid: false,
      error:
        'Separation of duties policy prevents self-approval of requests you initiated (Simulation guardrail).',
    };
  }

  if (params.request.status !== 'Pending' && params.request.status !== 'Revision requested') {
    return {
      valid: false,
      error: `Approval ${params.request.id} is already "${params.request.status}" and cannot be decided again.`,
    };
  }

  if (
    (params.action === 'Rejected' || params.action === 'Revision requested') &&
    params.reasonOrNote.trim().length < 5
  ) {
    return {
      valid: false,
      error: `Provide a written explanation (min 5 characters) before marking "${params.action}".`,
    };
  }

  return { valid: true };
}

export function executeApprovedApprovalSimulation(
  request: ApprovalRequest,
  simulateFailure = false,
): { ok: boolean; executionRecord: ApprovalExecutionRecord } {
  if (request.status !== 'Approved') {
    return {
      ok: false,
      executionRecord: {
        ...request.executionRecord,
        status: 'Failed (Simulated)',
        executedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        outcomeMessage: `Refused execution: approval status is "${request.status}", not "Approved".`,
      },
    };
  }

  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (simulateFailure) {
    return {
      ok: false,
      executionRecord: {
        executionId: request.executionRecord.executionId,
        status: 'Failed (Simulated)',
        executedAt: timeLabel,
        outcomeMessage:
          'Simulated execution step failed due to mock carrier API timeout; requires dispatcher escalation.',
      },
    };
  }

  return {
    ok: true,
    executionRecord: {
      executionId: request.executionRecord.executionId,
      status: 'Completed (Simulated)',
      executedAt: timeLabel,
      outcomeMessage: `Simulated action executed cleanly for ${request.relatedIncidentId} (no live dispatch triggered).`,
    },
  };
}
