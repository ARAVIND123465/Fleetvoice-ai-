import type { Geofence, GeofenceEvent } from '@/types/geofence.types';
import type { LocationAlert } from '@/types/locationAlert.types';
import type {
  TrackingSimulationScenario,
  VehicleLocation,
  VehicleRoute,
} from '@/types/tracking.types';
import { evaluateGeofenceTransitions } from './mockGeofence.service';
import { calculateRouteProgressSummary, computeLocationFreshness } from './mockTracking.service';

export function computeTrackingSimulationStep(params: {
  workspaceId: string;
  locations: ReadonlyArray<VehicleLocation>;
  routes: ReadonlyArray<VehicleRoute>;
  geofences: ReadonlyArray<Geofence>;
  previousInsideMap: Readonly<Record<string, ReadonlyArray<string>>>;
  tick: number;
  scenario: TrackingSimulationScenario;
  delayedThresholdMin: number;
  staleThresholdMin: number;
}): {
  nextLocations: VehicleLocation[];
  nextRoutes: VehicleRoute[];
  nextInsideMap: Record<string, string[]>;
  newGeofenceEvents: GeofenceEvent[];
  generatedAlerts: LocationAlert[];
} {
  const {
    workspaceId,
    locations,
    routes,
    geofences,
    previousInsideMap,
    tick,
    scenario,
    delayedThresholdMin,
    staleThresholdMin,
  } = params;

  const generatedAlerts: LocationAlert[] = [];

  const nextLocations = locations.map((loc) => {
    if (loc.workspaceId !== workspaceId) return { ...loc };

    // Never fabricate fresh GPS positions for Offline or unavailable units
    if (loc.trackingStatus === 'Offline' || loc.trackingStatus === 'Location unavailable') {
      const nextMinutes = loc.minutesSinceUpdate + 2;
      return {
        ...loc,
        minutesSinceUpdate: nextMinutes,
        freshness: computeLocationFreshness(
          nextMinutes,
          loc.trackingStatus,
          delayedThresholdMin,
          staleThresholdMin,
        ),
      };
    }

    // Deterministic scenario overrides when selected
    if (scenario === 'stale_gps' && loc.vehicleId === 'veh-kl07') {
      const staleMin = Math.max(loc.minutesSinceUpdate + 18, staleThresholdMin + 2);
      return {
        ...loc,
        trackingStatus: 'Idle' as const,
        speedKmph: 0,
        heading: 'Stationary' as const,
        sourceKind: 'Last known location' as const,
        minutesSinceUpdate: staleMin,
        lastKnownAt: `${staleMin}m ago`,
        freshness: computeLocationFreshness(
          staleMin,
          'Idle',
          delayedThresholdMin,
          staleThresholdMin,
        ),
      };
    }

    if (scenario === 'route_deviation' && loc.vehicleId === 'veh-ka05') {
      return {
        ...loc,
        x: Math.min(290, loc.x + 10),
        y: loc.y + 4,
        speedKmph: 42,
        trackingStatus: 'Delayed' as const,
        routeDeviated: true,
        currentLocationLabel: 'SH Bypass Detour near Dharmavaram',
        lastKnownLocationLabel: 'SH Bypass Detour near Dharmavaram',
      };
    }

    if (loc.trackingStatus === 'Breakdown reported' || loc.trackingStatus === 'Stopped') {
      return {
        ...loc,
        idleMinutes: loc.idleMinutes + 1,
      };
    }

    if (loc.trackingStatus === 'At warehouse' || loc.trackingStatus === 'Idle') {
      const nextIdle = loc.idleMinutes + 2;
      return {
        ...loc,
        idleMinutes: nextIdle,
      };
    }

    // Smooth deterministic advancement along target corridor for Moving / Delayed vehicles
    const route = routes.find((r) => r.vehicleId === loc.vehicleId);
    if (!route || route.points.length === 0) return { ...loc };

    const nextStop =
      route.points.find((p) => !p.completed) ?? route.points[route.points.length - 1];
    const dx = nextStop.x - loc.x;
    const dy = nextStop.y - loc.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= 3) {
      return {
        ...loc,
        x: nextStop.x,
        y: nextStop.y,
        speedKmph: 0,
        heading: 'Stationary' as const,
        trackingStatus: 'At warehouse' as const,
        currentLocationLabel: nextStop.label,
        lastKnownLocationLabel: nextStop.label,
        lastKnownAt: 'Just now',
        minutesSinceUpdate: 0,
        freshness: 'Recent update' as const,
      };
    }

    const stepSize = loc.trackingStatus === 'Delayed' ? 3 : 6;
    const nx = Number((loc.x + (dx / dist) * stepSize).toFixed(1));
    const ny = Number((loc.y + (dy / dist) * stepSize).toFixed(1));

    return {
      ...loc,
      x: nx,
      y: ny,
      lastKnownAt: 'Just now',
      minutesSinceUpdate: 0,
      freshness: 'Recent update' as const,
      sourceKind: 'Simulated telemetry' as const,
    };
  });

  const nextRoutes = routes.map((route) => {
    const updatedLoc = nextLocations.find((l) => l.vehicleId === route.vehicleId);
    if (!updatedLoc || route.workspaceId !== workspaceId) return route;
    const updatedPoints = route.points.map((pt) => {
      if (pt.completed) return pt;
      const d = Math.sqrt((pt.x - updatedLoc.x) ** 2 + (pt.y - updatedLoc.y) ** 2);
      return d <= 5 ? { ...pt, completed: true } : pt;
    });
    const draftRoute: VehicleRoute = {
      ...route,
      status: updatedLoc.routeDeviated ? 'Deviated' : route.status,
      points: updatedPoints,
    };
    return {
      ...draftRoute,
      progress: calculateRouteProgressSummary(draftRoute),
    };
  });

  const { nextInsideMap, newEvents } = evaluateGeofenceTransitions({
    locations: nextLocations,
    geofences,
    previousInsideMap,
    timestampLabel: `Tick #${tick}`,
  });

  if (scenario === 'route_deviation') {
    const deviated = nextLocations.find((l) => l.vehicleId === 'veh-ka05' && l.routeDeviated);
    if (deviated) {
      generatedAlerts.push({
        id: `LAL-DEV-${tick}`,
        workspaceId,
        category: 'Route deviation',
        vehicleId: deviated.vehicleId,
        vehicleReg: deviated.registrationNumber,
        driverName: deviated.driverName,
        shipmentId: deviated.shipmentId,
        locationLabel: deviated.currentLocationLabel,
        timestamp: `Tick #${tick} (Simulated)`,
        severity: 'High',
        status: 'New',
        reason: 'Vehicle departed planned NH-44 linehaul corridor onto bypass link.',
        suggestedNextAction: 'Run simulated driver check-in call to confirm detour.',
        assignedOperator: 'Unassigned',
        incidentRef: null,
      });
    }
  }

  return {
    nextLocations,
    nextRoutes,
    nextInsideMap,
    newGeofenceEvents: newEvents,
    generatedAlerts,
  };
}
