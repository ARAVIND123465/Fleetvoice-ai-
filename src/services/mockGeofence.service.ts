import type { Geofence, GeofenceEvent, GeofenceEventType } from '@/types/geofence.types';
import type { VehicleLocation } from '@/types/tracking.types';

export function radiusKmToPx(radiusKm: number): number {
  return Math.max(14, Math.min(54, Math.round(radiusKm * 1.4)));
}

export function isPointInsideGeofence(x: number, y: number, geofence: Geofence): boolean {
  if (!geofence.enabled || geofence.archived) return false;
  const dx = x - geofence.centerX;
  const dy = y - geofence.centerY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance <= geofence.radiusPx;
}

export function evaluateGeofenceTransitions(params: {
  locations: ReadonlyArray<VehicleLocation>;
  geofences: ReadonlyArray<Geofence>;
  previousInsideMap: Readonly<Record<string, ReadonlyArray<string>>>;
  timestampLabel: string;
}): {
  nextInsideMap: Record<string, string[]>;
  newEvents: GeofenceEvent[];
} {
  const { locations, geofences, previousInsideMap, timestampLabel } = params;
  const nextInsideMap: Record<string, string[]> = {};
  const newEvents: GeofenceEvent[] = [];

  locations.forEach((loc) => {
    // Do not fire new geofence transitions when signal is unavailable/offline
    if (loc.trackingStatus === 'Offline' || loc.trackingStatus === 'Location unavailable') {
      nextInsideMap[loc.vehicleId] = [...(previousInsideMap[loc.vehicleId] ?? [])];
      return;
    }

    const prevSet = new Set(previousInsideMap[loc.vehicleId] ?? []);
    const activeWorkspaceGeofences = geofences.filter(
      (g) => g.workspaceId === loc.workspaceId && g.enabled && !g.archived,
    );

    const currentInside: string[] = [];

    activeWorkspaceGeofences.forEach((geo) => {
      const inside = isPointInsideGeofence(loc.x, loc.y, geo);
      if (inside) {
        currentInside.push(geo.id);
        // Fire entry event ONLY when transitioning from outside -> inside (prevents duplicate entry events)
        if (!prevSet.has(geo.id) && geo.alertOnEntry) {
          const eventType: GeofenceEventType =
            geo.geofenceType === 'Warehouse' || geo.geofenceType === 'Distribution center'
              ? 'Warehouse arrival'
              : geo.geofenceType === 'Restricted operational zone'
                ? 'Unexpected location entry'
                : 'Vehicle entered geofence';

          newEvents.push({
            id: `GEV-${loc.vehicleId}-${geo.id}-${timestampLabel}`,
            workspaceId: loc.workspaceId,
            vehicleId: loc.vehicleId,
            vehicleReg: loc.registrationNumber,
            driverId: loc.driverId,
            tripId: loc.tripId,
            shipmentId: loc.shipmentId,
            geofenceId: geo.id,
            geofenceName: geo.name,
            eventTimestamp: timestampLabel,
            eventType,
            eventStatus:
              loc.idleMinutes >= geo.waitingThresholdMin ? 'Waiting threshold active' : 'Logged',
            operationalAction: `${loc.registrationNumber} entered ${geo.name}.`,
          });
        }
      } else if (prevSet.has(geo.id) && geo.alertOnExit) {
        const eventType: GeofenceEventType =
          geo.geofenceType === 'Warehouse' || geo.geofenceType === 'Distribution center'
            ? 'Warehouse departure'
            : 'Vehicle exited geofence';

        newEvents.push({
          id: `GEV-${loc.vehicleId}-${geo.id}-exit-${timestampLabel}`,
          workspaceId: loc.workspaceId,
          vehicleId: loc.vehicleId,
          vehicleReg: loc.registrationNumber,
          driverId: loc.driverId,
          tripId: loc.tripId,
          shipmentId: loc.shipmentId,
          geofenceId: geo.id,
          geofenceName: geo.name,
          eventTimestamp: timestampLabel,
          eventType,
          eventStatus: 'Resolved',
          operationalAction: `${loc.registrationNumber} departed ${geo.name}.`,
        });
      }
    });

    nextInsideMap[loc.vehicleId] = currentInside;
  });

  return { nextInsideMap, newEvents };
}
