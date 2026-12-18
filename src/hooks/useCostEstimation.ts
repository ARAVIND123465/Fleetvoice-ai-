import { useMemo } from 'react';
import { calculateOperationalCostEstimate } from '@/services/costEstimation.service';
import { useAnalyticsStore } from '@/stores/analytics.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useCostEstimation() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const costAssumption = useAnalyticsStore((s) => s.costAssumption);
  const setCostAssumption = useAnalyticsStore((s) => s.setCostAssumption);

  const incidents = useIncidentsStore((s) => s.incidents);
  const warehouseQueue = useTrackingStore((s) => s.warehouseQueue);
  const vehicles = useFleetStore((s) => s.vehicles);

  const estimate = useMemo(() => {
    const wsIncidents = incidents.filter(
      (i) =>
        i.workspaceId === activeWorkspace.id && i.status !== 'Closed' && i.status !== 'Cancelled',
    );
    const wsQueue = warehouseQueue.filter((q) => q.workspaceId === activeWorkspace.id);
    const wsVehicles = vehicles.filter(
      (v) =>
        v.workspaceId === activeWorkspace.id &&
        (v.status === 'Under maintenance' || v.status === 'Breakdown reported'),
    );

    return calculateOperationalCostEstimate(costAssumption, {
      openIncidentsCount: wsIncidents.length,
      totalWarehouseWaitingMinutes: wsQueue.reduce((s, q) => s + Math.max(0, q.waitingMinutes), 0),
      maintenanceOrBreakdownCount: wsVehicles.length,
    });
  }, [costAssumption, activeWorkspace.id, incidents, warehouseQueue, vehicles]);

  return {
    activeWorkspace,
    costAssumption,
    setCostAssumption,
    estimate,
  };
}
