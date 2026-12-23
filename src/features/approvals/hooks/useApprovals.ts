import { useCallback, useEffect, useState } from 'react';
import { approvalApi } from '../services/approvalApi';
import type {
  ApprovalLifecycleStatus,
  ApprovalPriority,
  ApprovalStatisticsResponse,
  BackendApprovalRequest,
} from '../types/approval.types';

export function useApprovals(
  reviewerToken: string | null,
  filters?: {
    status?: ApprovalLifecycleStatus;
    actionType?: string;
    priority?: ApprovalPriority;
    incidentId?: string;
  },
) {
  const [items, setItems] = useState<BackendApprovalRequest[]>([]);
  const [stats, setStats] = useState<ApprovalStatisticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statusFilter = filters?.status;
  const actionTypeFilter = filters?.actionType;
  const priorityFilter = filters?.priority;
  const incidentIdFilter = filters?.incidentId;

  const refresh = useCallback(async () => {
    if (!reviewerToken) {
      setItems([]);
      setStats(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.all([
        approvalApi.listApprovals(reviewerToken, {
          status: statusFilter,
          actionType: actionTypeFilter,
          priority: priorityFilter,
          incidentId: incidentIdFilter,
        }),
        approvalApi.getStatistics(reviewerToken),
      ]);
      setItems(listRes.items);
      setStats(statsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load approvals.');
    } finally {
      setLoading(false);
    }
  }, [reviewerToken, statusFilter, actionTypeFilter, priorityFilter, incidentIdFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { items, stats, loading, error, refresh };
}
