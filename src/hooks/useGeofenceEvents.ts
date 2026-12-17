import { useMemo } from 'react';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useGeofenceEvents(geofenceId?: string) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allEvents = useTrackingStore((s) => s.geofenceEvents);

  return useMemo(
    () =>
      allEvents.filter(
        (e) => e.workspaceId === activeWorkspace.id && (!geofenceId || e.geofenceId === geofenceId),
      ),
    [allEvents, activeWorkspace.id, geofenceId],
  );
}
