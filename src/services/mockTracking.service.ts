import type { WorkspaceRegion } from '@/types/fleet.types';
import type { GeofenceEvent } from '@/types/geofence.types';
import type { LocationAlert } from '@/types/locationAlert.types';
import type {
  LocationFreshness,
  TrackingStatus,
  VehicleLocation,
  VehicleRoute,
  WarehouseArrival,
} from '@/types/tracking.types';
import type { Warehouse } from '@/types/customer.types';
import type { FleetToolResult } from './mockFleet.service';

export interface TrackingKPIs {
  totalTracked: number;
  movingCount: number;
  stoppedCount: number;
  idleCount: number;
  offlineCount: number;
  staleCount: number;
  atWarehouseCount: number;
  activeDeviations: number;
  criticalAlerts: number;
}

export function computeLocationFreshness(
  minutesSinceUpdate: number,
  trackingStatus: TrackingStatus,
  delayedThresholdMin = 10,
  staleThresholdMin = 30,
): LocationFreshness {
  if (trackingStatus === 'Offline') return 'Offline';
  if (trackingStatus === 'Location unavailable') return 'Unknown';
  if (minutesSinceUpdate >= staleThresholdMin) return 'Stale location';
  if (minutesSinceUpdate >= delayedThresholdMin) return 'Delayed update';
  return 'Recent update';
}

export function calculateTrackingKPIs(
  locations: ReadonlyArray<VehicleLocation>,
  alerts: ReadonlyArray<LocationAlert>,
): TrackingKPIs {
  return {
    totalTracked: locations.length,
    movingCount: locations.filter((l) => l.trackingStatus === 'Moving').length,
    stoppedCount: locations.filter(
      (l) => l.trackingStatus === 'Stopped' || l.trackingStatus === 'Breakdown reported',
    ).length,
    idleCount: locations.filter((l) => l.trackingStatus === 'Idle').length,
    offlineCount: locations.filter(
      (l) => l.trackingStatus === 'Offline' || l.trackingStatus === 'Location unavailable',
    ).length,
    staleCount: locations.filter((l) => l.freshness === 'Stale location').length,
    atWarehouseCount: locations.filter((l) => l.trackingStatus === 'At warehouse').length,
    activeDeviations: locations.filter((l) => l.routeDeviated).length,
    criticalAlerts: alerts.filter(
      (a) =>
        (a.severity === 'Critical' || a.severity === 'High') &&
        a.status !== 'Resolved' &&
        a.status !== 'Dismissed',
    ).length,
  };
}

export function calculateRouteProgressSummary(route: VehicleRoute): VehicleRoute['progress'] {
  const stopPts = route.points.filter((p) => p.stopType);
  const totalStops = Math.max(1, stopPts.length || route.progress.totalStops);
  const completedStops = Math.min(totalStops, stopPts.filter((p) => p.completed).length);
  const remainingStops = Math.max(0, totalStops - completedStops);
  const completedCount = route.points.filter((p) => p.completed).length;
  const progressPct =
    route.status === 'Completed'
      ? 100
      : Math.min(98, Math.round((completedCount / Math.max(1, route.points.length)) * 100));
  const simulatedDistanceTraveledKm = Math.round(
    (route.progress.estimatedDistanceKm * progressPct) / 100,
  );
  return {
    totalStops,
    completedStops,
    remainingStops,
    progressPct,
    estimatedDistanceKm: route.progress.estimatedDistanceKm,
    simulatedDistanceTraveledKm,
  };
}

export function calculateWarehouseMetrics(
  warehouseId: string,
  queue: ReadonlyArray<WarehouseArrival>,
  alerts: ReadonlyArray<LocationAlert>,
) {
  const items = queue.filter((q) => q.warehouseId === warehouseId);
  const activeQueue = items.filter((q) => q.handlingStatus !== 'Done');
  const avgWaitingMinutes =
    activeQueue.length > 0
      ? Math.round(activeQueue.reduce((sum, i) => sum + i.waitingMinutes, 0) / activeQueue.length)
      : 0;
  const waitingAlerts = alerts.filter(
    (a) =>
      a.category === 'Warehouse waiting threshold exceeded' &&
      a.status !== 'Resolved' &&
      a.status !== 'Dismissed' &&
      activeQueue.some((q) => q.vehicleId === a.vehicleId),
  ).length;

  return {
    expectedCount: items.length + 1,
    arrivedCount: items.length,
    waitingCount: items.filter((i) => i.handlingStatus === 'Waiting').length,
    loadingCount: items.filter((i) => i.handlingStatus === 'Loading').length,
    unloadingCount: items.filter((i) => i.handlingStatus === 'Unloading').length,
    avgWaitingMinutes,
    waitingAlerts,
  };
}

export function deriveTrackingAnalytics(params: {
  locations: ReadonlyArray<VehicleLocation>;
  routes: ReadonlyArray<VehicleRoute>;
  geofenceEvents: ReadonlyArray<GeofenceEvent>;
  alerts: ReadonlyArray<LocationAlert>;
  warehouseQueue: ReadonlyArray<WarehouseArrival>;
  regionFilter?: 'All Regions' | WorkspaceRegion;
  categoryFilter?: string;
}) {
  const filteredLocs = params.locations.filter((l) => {
    if (
      params.regionFilter &&
      params.regionFilter !== 'All Regions' &&
      l.region !== params.regionFilter
    ) {
      return false;
    }
    if (
      params.categoryFilter &&
      params.categoryFilter !== 'All' &&
      l.vehicleCategory !== params.categoryFilter
    ) {
      return false;
    }
    return true;
  });

  const vehicleIds = new Set(filteredLocs.map((l) => l.vehicleId));
  const filteredRoutes = params.routes.filter((r) => vehicleIds.has(r.vehicleId));
  const filteredGeoEvents = params.geofenceEvents.filter((e) => vehicleIds.has(e.vehicleId));
  const filteredAlerts = params.alerts.filter((a) => vehicleIds.has(a.vehicleId));
  const filteredQueue = params.warehouseQueue.filter((q) => vehicleIds.has(q.vehicleId));

  const statusMap = new Map<string, number>();
  const freshnessMap = new Map<string, number>();
  const regionMap = new Map<string, number>();
  let idleSum = 0;

  filteredLocs.forEach((l) => {
    statusMap.set(l.trackingStatus, (statusMap.get(l.trackingStatus) ?? 0) + 1);
    freshnessMap.set(l.freshness, (freshnessMap.get(l.freshness) ?? 0) + 1);
    regionMap.set(l.region, (regionMap.get(l.region) ?? 0) + 1);
    idleSum += l.idleMinutes;
  });

  const alertMap = new Map<string, number>();
  filteredAlerts.forEach((a) => {
    alertMap.set(a.category, (alertMap.get(a.category) ?? 0) + 1);
  });

  const geoTypeMap = new Map<string, number>();
  filteredGeoEvents.forEach((e) => {
    geoTypeMap.set(e.eventType, (geoTypeMap.get(e.eventType) ?? 0) + 1);
  });

  const onlineCount = filteredLocs.filter(
    (l) => l.freshness !== 'Offline' && l.freshness !== 'Unknown',
  ).length;
  const trackingAvailabilityPct =
    filteredLocs.length > 0 ? Math.round((onlineCount / filteredLocs.length) * 100) : 0;

  const avgIdleMin = filteredLocs.length > 0 ? Math.round(idleSum / filteredLocs.length) : 0;
  const avgWarehouseWaitMin =
    filteredQueue.length > 0
      ? Math.round(
          filteredQueue.reduce((acc, q) => acc + q.waitingMinutes, 0) / filteredQueue.length,
        )
      : 0;

  return {
    trackingAvailabilityPct,
    avgIdleMin,
    avgWarehouseWaitMin,
    deviationCount: filteredLocs.filter((l) => l.routeDeviated).length,
    geofenceEventCount: filteredGeoEvents.length,
    movementSeries: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    freshnessSeries: Array.from(freshnessMap.entries()).map(([freshness, count]) => ({
      freshness,
      count,
    })),
    regionSeries: Array.from(regionMap.entries()).map(([region, count]) => ({ region, count })),
    alertSeries: Array.from(alertMap.entries()).map(([category, count]) => ({ category, count })),
    geofenceSeries: Array.from(geoTypeMap.entries()).map(([eventType, count]) => ({
      eventType,
      count,
    })),
    routeProgressSeries: filteredRoutes.map((r) => ({
      trip: r.tripId,
      progressPct: r.progress.progressPct,
    })),
  };
}

// Section 17 Voice AI Mock Location Tools
export function executeTrackingBusinessTool(
  toolName:
    | 'get_vehicle_location'
    | 'get_last_known_location'
    | 'get_vehicle_tracking_status'
    | 'get_vehicle_route'
    | 'get_trip_progress'
    | 'get_nearest_approved_depot'
    | 'get_warehouse_arrival_status'
    | 'get_warehouse_waiting_time'
    | 'get_geofence_events'
    | 'get_location_alerts'
    | 'prepare_location_incident'
    | 'request_location_update',
  input: {
    vehicleReg?: string;
    tripId?: string;
    warehouseName?: string;
    region?: WorkspaceRegion;
    reason?: string;
  },
  context: {
    locations: ReadonlyArray<VehicleLocation>;
    routes: ReadonlyArray<VehicleRoute>;
    geofenceEvents: ReadonlyArray<GeofenceEvent>;
    alerts: ReadonlyArray<LocationAlert>;
    warehouses: ReadonlyArray<Warehouse>;
    warehouseQueue: ReadonlyArray<WarehouseArrival>;
  },
): FleetToolResult {
  const regQuery = (input.vehicleReg ?? '').trim().toUpperCase();
  const matchedLoc = regQuery
    ? context.locations.find((l) => l.registrationNumber.toUpperCase() === regQuery)
    : undefined;

  if (toolName === 'get_nearest_approved_depot') {
    const dep =
      context.warehouses.find(
        (w) => (!input.region || w.region === input.region) && w.status === 'Operational',
      ) ?? context.warehouses[0];
    return {
      toolName,
      ok: Boolean(dep),
      simulated: true,
      message: dep
        ? `Nearest approved simulated depot option: ${dep.name} (${dep.city}).`
        : 'No operational depot found.',
      data: dep
        ? {
            warehouseId: dep.id,
            depotName: dep.name,
            city: dep.city,
            operatingHours: dep.operatingHours,
            verifiedDispatch: false,
          }
        : {},
    };
  }

  if (toolName === 'get_warehouse_arrival_status' || toolName === 'get_warehouse_waiting_time') {
    const q = (input.warehouseName ?? '').trim().toLowerCase();
    const queueItems = context.warehouseQueue.filter(
      (item) => !q || item.warehouseName.toLowerCase().includes(q),
    );
    const avgWait =
      queueItems.length > 0
        ? Math.round(queueItems.reduce((s, x) => s + x.waitingMinutes, 0) / queueItems.length)
        : 0;
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${queueItems.length} queue entry(ies); average simulated wait ${avgWait}m.`,
      data: {
        entries: queueItems.map((i) => ({
          vehicleReg: i.vehicleReg,
          status: i.handlingStatus,
          waitingMinutes: i.waitingMinutes,
        })),
        avgWaitMinutes: avgWait,
      },
    };
  }

  if (toolName === 'get_geofence_events') {
    const events = regQuery
      ? context.geofenceEvents.filter((e) => e.vehicleReg.toUpperCase() === regQuery)
      : context.geofenceEvents;
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Found ${events.length} simulated geofence event(s).`,
      data: { count: events.length, events: events.slice(0, 5) },
    };
  }

  if (toolName === 'get_location_alerts') {
    const alerts = regQuery
      ? context.alerts.filter((a) => a.vehicleReg.toUpperCase() === regQuery)
      : context.alerts;
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Found ${alerts.length} simulated location alert(s).`,
      data: { count: alerts.length, alerts: alerts.slice(0, 5) },
    };
  }

  if (toolName === 'get_trip_progress') {
    const tripQuery = (input.tripId ?? '').trim().toUpperCase();
    const route = context.routes.find((r) => r.tripId.toUpperCase() === tripQuery);
    if (!route) {
      return {
        toolName,
        ok: false,
        simulated: true,
        message: 'Trip route record not found in active workspace.',
        data: { error: 'TRIP_ROUTE_NOT_FOUND' },
      };
    }
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${route.tripId} is ${route.status} (${route.progress.progressPct}%).`,
      data: { ...route.progress, status: route.status, currentEta: route.currentEstimatedEta },
    };
  }

  if (!matchedLoc) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: `Vehicle ${regQuery || '(missing)'} tracking record not found in active workspace.`,
      data: { error: 'VEHICLE_TRACKING_NOT_FOUND' },
    };
  }

  if (toolName === 'get_vehicle_location') {
    const isFresh =
      matchedLoc.freshness === 'Recent update' &&
      matchedLoc.trackingStatus !== 'Offline' &&
      matchedLoc.trackingStatus !== 'Location unavailable';
    return {
      toolName,
      ok: isFresh,
      simulated: true,
      message: isFresh
        ? `Simulated location for ${matchedLoc.registrationNumber}: ${matchedLoc.currentLocationLabel}.`
        : `Fresh location unavailable (${matchedLoc.freshness}); last known: ${matchedLoc.lastKnownLocationLabel}.`,
      data: {
        registrationNumber: matchedLoc.registrationNumber,
        freshness: matchedLoc.freshness,
        sourceKind: matchedLoc.sourceKind,
        locationLabel: isFresh
          ? matchedLoc.currentLocationLabel
          : matchedLoc.lastKnownLocationLabel,
        verifiedLiveGps: false,
      },
    };
  }

  if (toolName === 'get_last_known_location') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Last known location for ${matchedLoc.registrationNumber} (${matchedLoc.lastKnownAt}): ${matchedLoc.lastKnownLocationLabel}.`,
      data: {
        lastKnownLocationLabel: matchedLoc.lastKnownLocationLabel,
        lastKnownAt: matchedLoc.lastKnownAt,
        freshness: matchedLoc.freshness,
      },
    };
  }

  if (toolName === 'get_vehicle_tracking_status') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${matchedLoc.registrationNumber}: ${matchedLoc.trackingStatus} · Freshness: ${matchedLoc.freshness}.`,
      data: {
        trackingStatus: matchedLoc.trackingStatus,
        freshness: matchedLoc.freshness,
        speedKmph: matchedLoc.speedKmph,
        heading: matchedLoc.heading,
      },
    };
  }

  if (toolName === 'get_vehicle_route') {
    const route = context.routes.find((r) => r.vehicleId === matchedLoc.vehicleId);
    return {
      toolName,
      ok: Boolean(route),
      simulated: true,
      message: route
        ? `Route ${route.id}: ${route.origin} -> ${route.destination} (${route.status}).`
        : 'Vehicle currently has no active corridor route.',
      data: route
        ? {
            routeId: route.id,
            status: route.status,
            progressPct: route.progress.progressPct,
            deviated: route.status === 'Deviated',
          }
        : {},
    };
  }

  if (toolName === 'prepare_location_incident') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Proposed location incident draft for ${matchedLoc.registrationNumber} at ${matchedLoc.lastKnownLocationLabel} (Requires human dispatcher confirmation).`,
      data: {
        vehicleReg: matchedLoc.registrationNumber,
        location: matchedLoc.lastKnownLocationLabel,
        reason: input.reason ?? 'Roadside stop / deviation review',
        status: 'Proposed',
        requiresHumanApproval: true,
      },
    };
  }

  return {
    toolName: 'request_location_update',
    ok: matchedLoc.trackingStatus !== 'Offline',
    simulated: true,
    message:
      matchedLoc.trackingStatus === 'Offline'
        ? `Cannot ping ${matchedLoc.registrationNumber} while Offline; showing last known position (${matchedLoc.lastKnownAt}).`
        : `Queued simulated location check-in request for ${matchedLoc.registrationNumber}.`,
    data: {
      vehicleReg: matchedLoc.registrationNumber,
      trackingStatus: matchedLoc.trackingStatus,
      lastKnownAt: matchedLoc.lastKnownAt,
    },
  };
}
