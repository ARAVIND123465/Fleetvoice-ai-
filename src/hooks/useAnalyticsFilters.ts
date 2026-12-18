import { useMemo } from 'react';
import { useAnalyticsStore } from '@/stores/analytics.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useAnalyticsFilters() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const rawFilter = useAnalyticsStore((s) => s.filter);
  const updateFilter = useAnalyticsStore((s) => s.updateFilter);
  const updateDateRange = useAnalyticsStore((s) => s.updateDateRange);
  const resetFilter = useAnalyticsStore((s) => s.resetFilter);

  const filter = useMemo(
    () => ({ ...rawFilter, workspaceId: activeWorkspace.id }),
    [rawFilter, activeWorkspace.id],
  );

  return {
    activeWorkspace,
    filter,
    updateFilter,
    updateDateRange,
    resetFilter: () => resetFilter(activeWorkspace.id),
  };
}
