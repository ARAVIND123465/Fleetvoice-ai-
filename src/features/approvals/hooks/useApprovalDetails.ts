import { useCallback, useEffect, useState } from 'react';
import { approvalApi } from '../services/approvalApi';
import type { ApprovalTimelineResponse, BackendApprovalRequest } from '../types/approval.types';

export function useApprovalDetails(reviewerToken: string | null, approvalId: string | null) {
  const [approval, setApproval] = useState<BackendApprovalRequest | null>(null);
  const [timeline, setTimeline] = useState<ApprovalTimelineResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!reviewerToken || !approvalId) {
      setApproval(null);
      setTimeline(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [detailRes, timelineRes] = await Promise.all([
        approvalApi.getApproval(reviewerToken, approvalId),
        approvalApi.getTimeline(reviewerToken, approvalId),
      ]);
      setApproval(detailRes);
      setTimeline(timelineRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load approval details.');
    } finally {
      setLoading(false);
    }
  }, [reviewerToken, approvalId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { approval, timeline, loading, error, refresh };
}
