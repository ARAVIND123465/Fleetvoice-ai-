import { create } from 'zustand';
import { INITIAL_GEOFENCES, INITIAL_GEOFENCE_EVENTS } from '@/data/geofences.mock';
import { INITIAL_LOCATION_HISTORY } from '@/data/locationHistory.mock';
import { INITIAL_VEHICLE_ROUTES } from '@/data/routes.mock';
import {
  INITIAL_LOCATION_ALERTS,
  INITIAL_VEHICLE_LOCATIONS,
  INITIAL_WAREHOUSE_QUEUE,
} from '@/data/tracking.mock';
import type { GeofenceFormValues } from '@/schemas/geofence.schema';
import { evaluateGeofenceTransitions, radiusKmToPx } from '@/services/mockGeofence.service';
import { computeLocationFreshness } from '@/services/mockTracking.service';
import { computeTrackingSimulationStep } from '@/services/trackingSimulation.service';
import type { Geofence, GeofenceEvent } from '@/types/geofence.types';
import type { LocationAlert, LocationAlertStatus } from '@/types/locationAlert.types';
import type {
  LocationHistory,
  TrackingSimulationScenario,
  TrackingSimulationSpeed,
  TrackingSimulationState,
  TrackingViewportState,
  VehicleLocation,
  VehicleRoute,
  WarehouseArrival,
} from '@/types/tracking.types';

function cloneLocations(): VehicleLocation[] {
  return INITIAL_VEHICLE_LOCATIONS.map((l) => ({ ...l }));
}

function cloneRoutes(): VehicleRoute[] {
  return INITIAL_VEHICLE_ROUTES.map((r) => ({
    ...r,
    points: r.points.map((p) => ({ ...p })),
    deviationPoints: r.deviationPoints.map((d) => ({ ...d })),
    progress: { ...r.progress },
  }));
}

function cloneGeofences(): Geofence[] {
  return INITIAL_GEOFENCES.map((g) => ({ ...g }));
}

function cloneGeoEvents(): GeofenceEvent[] {
  return INITIAL_GEOFENCE_EVENTS.map((e) => ({ ...e }));
}

function cloneAlerts(): LocationAlert[] {
  return INITIAL_LOCATION_ALERTS.map((a) => ({ ...a }));
}

function cloneQueue(): WarehouseArrival[] {
  return INITIAL_WAREHOUSE_QUEUE.map((q) => ({ ...q }));
}

function cloneHistory(): LocationHistory[] {
  return INITIAL_LOCATION_HISTORY.map((h) => ({
    ...h,
    points: h.points.map((p) => ({ ...p })),
  }));
}

function seedInsideMap(): Record<string, string[]> {
  return evaluateGeofenceTransitions({
    locations: INITIAL_VEHICLE_LOCATIONS,
    geofences: INITIAL_GEOFENCES,
    previousInsideMap: {},
    timestampLabel: 'Initial',
  }).nextInsideMap;
}

const DEFAULT_VIEWPORT: TrackingViewportState = {
  zoom: 1,
  panX: 0,
  panY: 0,
  fullscreen: false,
  showRoutes: true,
  showGeofences: true,
  showWarehouses: true,
  clusterMarkers: false,
};

const DEFAULT_SIMULATION: TrackingSimulationState = {
  status: 'idle',
  tick: 0,
  speedMultiplier: 1,
  activeScenario: 'corridor_flow',
  freshnessThresholdDelayedMin: 10,
  freshnessThresholdStaleMin: 30,
  followVehicleId: null,
};

export interface TrackingStoreState {
  locations: VehicleLocation[];
  routes: VehicleRoute[];
  geofences: Geofence[];
  geofenceEvents: GeofenceEvent[];
  insideGeofenceIdsByVehicle: Record<string, string[]>;
  alerts: LocationAlert[];
  warehouseQueue: WarehouseArrival[];
  historyRecords: LocationHistory[];

  selectedVehicleId: string | null;
  selectedGeofenceId: string | null;
  viewport: TrackingViewportState;
  simulation: TrackingSimulationState;
  lastUpdatedLabel: string;

  selectVehicle: (vehicleId: string | null) => void;
  selectGeofence: (geofenceId: string | null) => void;
  setFollowVehicle: (vehicleId: string | null) => void;

  setViewport: (patch: Partial<TrackingViewportState>) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  panBy: (dx: number, dy: number) => void;
  resetViewport: () => void;
  centerOnVehicle: (vehicleId: string) => void;
  fitAllVehicles: () => void;

  createGeofence: (workspaceId: string, values: GeofenceFormValues) => Geofence;
  updateGeofence: (geofenceId: string, values: GeofenceFormValues) => void;
  toggleGeofenceEnabled: (geofenceId: string) => void;
  archiveGeofence: (geofenceId: string) => void;

  acknowledgeAlert: (alertId: string, operatorName: string) => void;
  assignAlertOperator: (alertId: string, operatorName: string) => void;
  resolveAlert: (alertId: string, operatorName: string) => void;
  dismissAlert: (alertId: string) => void;
  createLocationAlert: (alert: Omit<LocationAlert, 'id'>) => LocationAlert;

  setFreshnessThresholds: (delayedMin: number, staleMin: number) => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  setSimulationSpeed: (speed: TrackingSimulationSpeed) => void;
  triggerScenario: (workspaceId: string, scenario: TrackingSimulationScenario) => void;
  advanceSimulationTick: (workspaceId: string) => void;
  refreshSnapshot: () => void;
  resetTrackingStore: () => void;
}

export const useTrackingStore = create<TrackingStoreState>((set, get) => ({
  locations: cloneLocations(),
  routes: cloneRoutes(),
  geofences: cloneGeofences(),
  geofenceEvents: cloneGeoEvents(),
  insideGeofenceIdsByVehicle: seedInsideMap(),
  alerts: cloneAlerts(),
  warehouseQueue: cloneQueue(),
  historyRecords: cloneHistory(),

  selectedVehicleId: 'veh-ka01',
  selectedGeofenceId: 'GEO-102',
  viewport: { ...DEFAULT_VIEWPORT },
  simulation: { ...DEFAULT_SIMULATION },
  lastUpdatedLabel: 'Seeded snapshot',

  selectVehicle: (vehicleId) =>
    set((state) => {
      if (!vehicleId || state.simulation.followVehicleId === null) {
        return { selectedVehicleId: vehicleId };
      }
      return {
        selectedVehicleId: vehicleId,
        simulation: { ...state.simulation, followVehicleId: vehicleId },
      };
    }),

  selectGeofence: (geofenceId) => set({ selectedGeofenceId: geofenceId }),

  setFollowVehicle: (vehicleId) =>
    set((state) => ({
      selectedVehicleId: vehicleId ?? state.selectedVehicleId,
      simulation: { ...state.simulation, followVehicleId: vehicleId },
    })),

  setViewport: (patch) => set((state) => ({ viewport: { ...state.viewport, ...patch } })),

  zoomIn: () =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: Math.min(2, Number((state.viewport.zoom + 0.2).toFixed(2))),
      },
    })),

  zoomOut: () =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: Math.max(0.75, Number((state.viewport.zoom - 0.2).toFixed(2))),
      },
    })),

  panBy: (dx, dy) =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        panX: Math.max(-180, Math.min(180, state.viewport.panX + dx)),
        panY: Math.max(-140, Math.min(140, state.viewport.panY + dy)),
      },
    })),

  resetViewport: () =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: 1,
        panX: 0,
        panY: 0,
      },
    })),

  centerOnVehicle: (vehicleId) => {
    const loc = get().locations.find((l) => l.vehicleId === vehicleId);
    if (!loc) return;
    set((state) => ({
      selectedVehicleId: vehicleId,
      viewport: {
        ...state.viewport,
        zoom: Math.max(1.25, state.viewport.zoom),
        panX: Math.round(270 - loc.x),
        panY: Math.round(195 - loc.y),
      },
    }));
  },

  fitAllVehicles: () =>
    set((state) => ({
      viewport: { ...state.viewport, zoom: 1, panX: 0, panY: 0 },
    })),

  createGeofence: (workspaceId, values) => {
    const newGeo: Geofence = {
      id: `GEO-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId,
      name: values.name.trim(),
      geofenceType: values.geofenceType,
      centerLabel: values.centerLabel.trim(),
      centerX: values.centerX,
      centerY: values.centerY,
      radiusKm: values.radiusKm,
      radiusPx: radiusKmToPx(values.radiusKm),
      region: values.region,
      relatedWarehouseId: values.relatedWarehouseId?.trim() || null,
      enabled: values.enabled,
      alertOnEntry: values.alertOnEntry,
      alertOnExit: values.alertOnExit,
      waitingThresholdMin: values.waitingThresholdMin,
      archived: false,
    };

    set((state) => {
      const nextGeos = [newGeo, ...state.geofences];
      const evalRes = evaluateGeofenceTransitions({
        locations: state.locations,
        geofences: nextGeos,
        previousInsideMap: state.insideGeofenceIdsByVehicle,
        timestampLabel: 'Geofence Created',
      });
      return {
        geofences: nextGeos,
        selectedGeofenceId: newGeo.id,
        insideGeofenceIdsByVehicle: evalRes.nextInsideMap,
        geofenceEvents: [...evalRes.newEvents, ...state.geofenceEvents],
      };
    });

    return newGeo;
  },

  updateGeofence: (geofenceId, values) => {
    set((state) => ({
      geofences: state.geofences.map((g) =>
        g.id === geofenceId
          ? {
              ...g,
              name: values.name.trim(),
              geofenceType: values.geofenceType,
              centerLabel: values.centerLabel.trim(),
              centerX: values.centerX,
              centerY: values.centerY,
              radiusKm: values.radiusKm,
              radiusPx: radiusKmToPx(values.radiusKm),
              region: values.region,
              relatedWarehouseId: values.relatedWarehouseId?.trim() || null,
              enabled: values.enabled,
              alertOnEntry: values.alertOnEntry,
              alertOnExit: values.alertOnExit,
              waitingThresholdMin: values.waitingThresholdMin,
            }
          : g,
      ),
    }));
  },

  toggleGeofenceEnabled: (geofenceId) =>
    set((state) => ({
      geofences: state.geofences.map((g) =>
        g.id === geofenceId ? { ...g, enabled: !g.enabled } : g,
      ),
    })),

  archiveGeofence: (geofenceId) =>
    set((state) => ({
      geofences: state.geofences.map((g) =>
        g.id === geofenceId ? { ...g, archived: true, enabled: false } : g,
      ),
    })),

  acknowledgeAlert: (alertId, operatorName) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId
          ? {
              ...a,
              status: 'Acknowledged' as LocationAlertStatus,
              assignedOperator: operatorName,
            }
          : a,
      ),
    })),

  assignAlertOperator: (alertId, operatorName) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId ? { ...a, assignedOperator: operatorName, status: 'Under review' } : a,
      ),
    })),

  resolveAlert: (alertId, operatorName) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId
          ? { ...a, status: 'Resolved' as LocationAlertStatus, assignedOperator: operatorName }
          : a,
      ),
    })),

  dismissAlert: (alertId) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId ? { ...a, status: 'Dismissed' as LocationAlertStatus } : a,
      ),
    })),

  createLocationAlert: (alert) => {
    const item: LocationAlert = { ...alert, id: `LAL-${Date.now().toString().slice(-4)}` };
    set((state) => ({ alerts: [item, ...state.alerts] }));
    return item;
  },

  setFreshnessThresholds: (delayedMin, staleMin) =>
    set((state) => ({
      simulation: {
        ...state.simulation,
        freshnessThresholdDelayedMin: delayedMin,
        freshnessThresholdStaleMin: staleMin,
      },
      locations: state.locations.map((l) => ({
        ...l,
        freshness: computeLocationFreshness(
          l.minutesSinceUpdate,
          l.trackingStatus,
          delayedMin,
          staleMin,
        ),
      })),
    })),

  startSimulation: () =>
    set((state) => ({
      simulation: { ...state.simulation, status: 'running' },
    })),

  pauseSimulation: () =>
    set((state) => ({
      simulation: { ...state.simulation, status: 'paused' },
    })),

  resetSimulation: () =>
    set({
      locations: cloneLocations(),
      routes: cloneRoutes(),
      geofenceEvents: cloneGeoEvents(),
      alerts: cloneAlerts(),
      insideGeofenceIdsByVehicle: seedInsideMap(),
      simulation: { ...DEFAULT_SIMULATION },
      lastUpdatedLabel: 'Reset snapshot',
    }),

  setSimulationSpeed: (speed) =>
    set((state) => ({
      simulation: { ...state.simulation, speedMultiplier: speed },
    })),

  triggerScenario: (workspaceId, scenario) =>
    set((state) => {
      const nextTick = state.simulation.tick + 1;
      const step = computeTrackingSimulationStep({
        workspaceId,
        locations: state.locations,
        routes: state.routes,
        geofences: state.geofences,
        previousInsideMap: state.insideGeofenceIdsByVehicle,
        tick: nextTick,
        scenario,
        delayedThresholdMin: state.simulation.freshnessThresholdDelayedMin,
        staleThresholdMin: state.simulation.freshnessThresholdStaleMin,
      });

      return {
        locations: step.nextLocations,
        routes: step.nextRoutes,
        insideGeofenceIdsByVehicle: step.nextInsideMap,
        geofenceEvents: [...step.newGeofenceEvents, ...state.geofenceEvents],
        alerts: [...step.generatedAlerts, ...state.alerts],
        simulation: {
          ...state.simulation,
          activeScenario: scenario,
          tick: nextTick,
        },
        lastUpdatedLabel: `Scenario: ${scenario} · Tick #${nextTick}`,
      };
    }),

  advanceSimulationTick: (workspaceId) =>
    set((state) => {
      const nextTick = state.simulation.tick + 1;
      const step = computeTrackingSimulationStep({
        workspaceId,
        locations: state.locations,
        routes: state.routes,
        geofences: state.geofences,
        previousInsideMap: state.insideGeofenceIdsByVehicle,
        tick: nextTick,
        scenario: state.simulation.activeScenario,
        delayedThresholdMin: state.simulation.freshnessThresholdDelayedMin,
        staleThresholdMin: state.simulation.freshnessThresholdStaleMin,
      });

      const followedLoc = state.simulation.followVehicleId
        ? step.nextLocations.find((l) => l.vehicleId === state.simulation.followVehicleId)
        : null;

      return {
        locations: step.nextLocations,
        routes: step.nextRoutes,
        insideGeofenceIdsByVehicle: step.nextInsideMap,
        geofenceEvents: [...step.newGeofenceEvents, ...state.geofenceEvents],
        alerts: [...step.generatedAlerts, ...state.alerts],
        simulation: {
          ...state.simulation,
          tick: nextTick,
        },
        viewport: followedLoc
          ? {
              ...state.viewport,
              panX: Math.round(270 - followedLoc.x),
              panY: Math.round(195 - followedLoc.y),
            }
          : state.viewport,
        lastUpdatedLabel: `Simulated Tick #${nextTick}`,
      };
    }),

  refreshSnapshot: () =>
    set((state) => ({
      lastUpdatedLabel: `Refreshed · Tick #${state.simulation.tick}`,
    })),

  resetTrackingStore: () =>
    set({
      locations: cloneLocations(),
      routes: cloneRoutes(),
      geofences: cloneGeofences(),
      geofenceEvents: cloneGeoEvents(),
      insideGeofenceIdsByVehicle: seedInsideMap(),
      alerts: cloneAlerts(),
      warehouseQueue: cloneQueue(),
      historyRecords: cloneHistory(),
      selectedVehicleId: 'veh-ka01',
      selectedGeofenceId: 'GEO-102',
      viewport: { ...DEFAULT_VIEWPORT },
      simulation: { ...DEFAULT_SIMULATION },
      lastUpdatedLabel: 'Seeded snapshot',
    }),
}));
