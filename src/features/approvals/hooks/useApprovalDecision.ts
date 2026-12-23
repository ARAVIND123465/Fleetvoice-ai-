import { useCallback, useState } from 'react';
import { approvalApi } from '../services/approvalApi';
import type {
  ApprovalDecisionResponse,
  BackendApprovalRequest,
  EscalationRecord,
} from '../types/approval.types';

export function useApprovalDecision(reviewerToken: string | null) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approve = useCallback(
    async (
      approval: BackendApprovalRequest,
      comment?: string,
    ): Promise<ApprovalDecisionResponse | null> => {
      if (!reviewerToken || submitting) return null;
      setSubmitting(true);
      setError(null);
      try {
        return await approvalApi.approve(reviewerToken, approval.approval_id, {
          comment,
          expected_version: approval.version,
          expected_fingerprint: approval.action_fingerprint,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Approval failed.');
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [reviewerToken, submitting],
  );

  const reject = useCallback(
    async (
      approval: BackendApprovalRequest,
      reason: string,
    ): Promise<ApprovalDecisionResponse | null> => {
      if (!reviewerToken || submitting) return null;
      if (reason.trim().length < 3) {
        setError('Rejection reason must be at least 3 characters.');
        return null;
      }
      setSubmitting(true);
      setError(null);
      try {
        return await approvalApi.reject(reviewerToken, approval.approval_id, {
          reason: reason.trim(),
          expected_version: approval.version,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Rejection failed.');
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [reviewerToken, submitting],
  );

  const requestRevision = useCallback(
    async (
      approval: BackendApprovalRequest,
      feedback: string,
    ): Promise<ApprovalDecisionResponse | null> => {
      if (!reviewerToken || submitting) return null;
      if (feedback.trim().length < 3) {
        setError('Revision feedback must be at least 3 characters.');
        return null;
      }
      setSubmitting(true);
      setError(null);
      try {
        return await approvalApi.requestRevision(reviewerToken, approval.approval_id, {
          feedback: feedback.trim(),
          expected_version: approval.version,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Revision request failed.');
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [reviewerToken, submitting],
  );

  const escalate = useCallback(
    async (approvalId: string, reason: string): Promise<EscalationRecord | null> => {
      if (!reviewerToken || submitting) return null;
      if (reason.trim().length < 3) {
        setError('Escalation reason must be at least 3 characters.');
        return null;
      }
      setSubmitting(true);
      setError(null);
      try {
        return await approvalApi.escalate(reviewerToken, approvalId, reason.trim());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Escalation failed.');
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [reviewerToken, submitting],
  );

  return { submitting, error, setError, approve, reject, requestRevision, escalate };
}
