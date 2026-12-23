import { FRONTEND_ENV } from '@/config/env';
import type {
  ApprovalDecisionResponse,
  ApprovalLifecycleStatus,
  ApprovalListResponse,
  ApprovalPriority,
  ApprovalStatisticsResponse,
  ApprovalTimelineResponse,
  BackendApprovalRequest,
  DevReviewerSessionResponse,
  EscalationRecord,
  ReviewerRole,
} from '../types/approval.types';

const DEFAULT_BASE = `${FRONTEND_ENV.apiBaseUrl}/api/v1/approvals`;

function buildHeaders(reviewerToken?: string | null): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (reviewerToken) {
    headers['X-Reviewer-Token'] = reviewerToken;
  }
  return headers;
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: { message?: string } };
      if (data?.error?.message) {
        message = data.error.message;
      }
    } catch {
      // Keep fallback message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const approvalApi = {
  async createDevReviewerSession(
    role: ReviewerRole = 'dispatcher',
    displayName = 'Dev Fleet Dispatcher',
  ): Promise<DevReviewerSessionResponse> {
    const res = await fetch(`${DEFAULT_BASE}/reviewer-session`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        reviewer_id: `rev_ui_${role}`,
        display_name: displayName,
        role,
      }),
    });
    return parseResponse<DevReviewerSessionResponse>(res);
  },

  async listApprovals(
    token: string,
    filters?: {
      status?: ApprovalLifecycleStatus;
      actionType?: string;
      priority?: ApprovalPriority;
      incidentId?: string;
    },
  ): Promise<ApprovalListResponse> {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.actionType) params.set('action_type', filters.actionType);
    if (filters?.priority) params.set('priority', filters.priority);
    if (filters?.incidentId) params.set('incident_id', filters.incidentId);
    const qs = params.toString();
    const res = await fetch(`${DEFAULT_BASE}${qs ? `?${qs}` : ''}`, {
      headers: buildHeaders(token),
    });
    return parseResponse<ApprovalListResponse>(res);
  },

  async getApproval(token: string, approvalId: string): Promise<BackendApprovalRequest> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}`, {
      headers: buildHeaders(token),
    });
    return parseResponse<BackendApprovalRequest>(res);
  },

  async getStatistics(token: string): Promise<ApprovalStatisticsResponse> {
    const res = await fetch(`${DEFAULT_BASE}/statistics`, {
      headers: buildHeaders(token),
    });
    return parseResponse<ApprovalStatisticsResponse>(res);
  },

  async getTimeline(token: string, approvalId: string): Promise<ApprovalTimelineResponse> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}/timeline`, {
      headers: buildHeaders(token),
    });
    return parseResponse<ApprovalTimelineResponse>(res);
  },

  async approve(
    token: string,
    approvalId: string,
    payload: {
      comment?: string;
      expected_version?: number;
      expected_fingerprint?: string;
    },
  ): Promise<ApprovalDecisionResponse> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}/approve`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    return parseResponse<ApprovalDecisionResponse>(res);
  },

  async reject(
    token: string,
    approvalId: string,
    payload: { reason: string; expected_version?: number },
  ): Promise<ApprovalDecisionResponse> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}/reject`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    return parseResponse<ApprovalDecisionResponse>(res);
  },

  async requestRevision(
    token: string,
    approvalId: string,
    payload: { feedback: string; expected_version?: number },
  ): Promise<ApprovalDecisionResponse> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}/request-revision`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify(payload),
    });
    return parseResponse<ApprovalDecisionResponse>(res);
  },

  async cancel(
    token: string,
    approvalId: string,
    reason: string,
  ): Promise<ApprovalDecisionResponse> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}/cancel`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify({ reason }),
    });
    return parseResponse<ApprovalDecisionResponse>(res);
  },

  async escalate(token: string, approvalId: string, reason: string): Promise<EscalationRecord> {
    const res = await fetch(`${DEFAULT_BASE}/${encodeURIComponent(approvalId)}/escalate`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify({ reason }),
    });
    return parseResponse<EscalationRecord>(res);
  },
};
