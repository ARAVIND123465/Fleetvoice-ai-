import { useMemo } from 'react';
import { useConversationsStore } from '@/stores/conversations.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useVehicleTracking(vehicleId: string | undefined) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const locations = useTrackingStore((s) => s.locations);
  const routes = useTrackingStore((s) => s.routes);
  const alerts = useTrackingStore((s) => s.alerts);
  const geofenceEvents = useTrackingStore((s) => s.geofenceEvents);
  const historyRecords = useTrackingStore((s) => s.historyRecords);
  const calls = useConversationsStore((s) => s.calls);

  return useMemo(() => {
    const location = locations.find(
      (l) => l.vehicleId === vehicleId && l.workspaceId === activeWorkspace.id,
    );
    const route = routes.find((r) => r.vehicleId === vehicleId);
    const vehicleAlerts = alerts.filter(
      (a) => a.vehicleId === vehicleId && a.workspaceId === activeWorkspace.id,
    );
    const vehicleGeoEvents = geofenceEvents.filter(
      (e) => e.vehicleId === vehicleId && e.workspaceId === activeWorkspace.id,
    );
    const history = historyRecords.find((h) => h.vehicleId === vehicleId);
    const relatedCalls = calls.filter(
      (c) =>
        c.workspaceId === activeWorkspace.id &&
        location &&
        c.relatedVehicleReg === location.registrationNumber,
    );

    return {
      location,
      route,
      alerts: vehicleAlerts,
      geofenceEvents: vehicleGeoEvents,
      history,
      relatedCalls,
    };
  }, [
    locations,
    routes,
    alerts,
    geofenceEvents,
    historyRecords,
    calls,
    vehicleId,
    activeWorkspace.id,
  ]);
}
