import { useMemo } from 'react';
import {
  buildExecutiveTrends,
  computeExecutiveAnalytics,
  computeWarehousePerformance,
} from '@/services/analyticsCalculation.service';
import { useAnalyticsStore } from '@/stores/analytics.store';
import { useConversationsStore } from '@/stores/conversations.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useAnalyticsMetrics() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const rawFilter = useAnalyticsStore((s) => s.filter);
  const costAssumption = useAnalyticsStore((s) => s.costAssumption);

  const shipments = useShipmentsStore((s) => s.shipments);
  const vehicles = useFleetStore((s) => s.vehicles);
  const locations = useTrackingStore((s) => s.locations);
  const warehouseQueue = useTrackingStore((s) => s.warehouseQueue);
  const warehouses = useCustomersStore((s) => s.warehouses);
  const calls = useConversationsStore((s) => s.calls);
  const incidents = useIncidentsStore((s) => s.incidents);
  const workflowExecutions = useWorkflowExecutionStore((s) => s.executions);

  const filter = useMemo(
    () => ({ ...rawFilter, workspaceId: activeWorkspace.id }),
    [rawFilter, activeWorkspace.id],
  );

  const summary = useMemo(
    () =>
      computeExecutiveAnalytics({
        filter,
        costAssumption,
        shipments,
        vehicles,
        locations,
        warehouseQueue,
        calls,
        incidents,
        workflowExecutions,
      }),
    [
      filter,
      costAssumption,
      shipments,
      vehicles,
      locations,
      warehouseQueue,
      calls,
      incidents,
      workflowExecutions,
    ],
  );

  const trendPoints = useMemo(() => buildExecutiveTrends(summary), [summary]);

  const warehouseSummaries = useMemo(
    () =>
      computeWarehousePerformance({
        warehouses,
        queue: warehouseQueue,
        incidents,
        workspaceId: activeWorkspace.id,
      }),
    [warehouses, warehouseQueue, incidents, activeWorkspace.id],
  );

  return {
    activeWorkspace,
    filter,
    summary,
    trendPoints,
    warehouseSummaries,
  };
}
