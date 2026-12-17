import type { WorkspaceRegion } from './fleet.types';

export type TrackingStatus =
  | 'Moving'
  | 'Stopped'
  | 'Idle'
  | 'At warehouse'
  | 'Delayed'
  | 'Breakdown reported'
  | 'Offline'
  | 'Location unavailable';

export type LocationFreshness =
  'Recent update' | 'Delayed update' | 'Stale location' | 'Offline' | 'Unknown';

export type LocationSourceKind =
  'Simulated telemetry' | 'Last known location' | 'Estimated location';

export type MovementHeading = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'Stationary';

export type RouteStatus =
  'Planned' | 'In progress' | 'Completed' | 'Delayed' | 'Deviated' | 'Interrupted';

export interface TrackingCityNode {
  id: string;
  name: string;
  state: string;
  region: WorkspaceRegion;
  x: number;
  y: number;
}

export interface TrackingCorridorEdge {
  id: string;
  fromCityId: string;
  toCityId: string;
  label: string;
}

export interface RoutePoint {
  id: string;
  label: string;
  x: number;
  y: number;
  completed?: boolean;
  isDeviated?: boolean;
  stopType?: string;
  timestamp?: string;
}

export interface RouteProgress {
  totalStops: number;
  completedStops: number;
  remainingStops: number;
  progressPct: number;
  estimatedDistanceKm: number;
  simulatedDistanceTraveledKm: number;
}

export interface VehicleRoute {
  id: string;
  workspaceId: string;
  tripId: string;
  vehicleId: string;
  origin: string;
  destination: string;
  plannedArrival: string;
  currentEstimatedEta: string;
  status: RouteStatus;
  points: RoutePoint[];
  deviationPoints: RoutePoint[];
  progress: RouteProgress;
}

export interface LocationUpdate {
  timestamp: string;
  minutesSinceUpdate: number;
  simulatedSpeedKmph: number;
  heading: MovementHeading;
  locationLabel: string;
  sourceKind: LocationSourceKind;
  x: number;
  y: number;
}

export interface VehicleLocation {
  vehicleId: string;
  workspaceId: string;
  registrationNumber: string;
  vehicleCategory: string;
  driverId: string | null;
  driverName: string;
  shipmentId: string | null;
  tripId: string | null;
  region: WorkspaceRegion;
  destination: string;
  trackingStatus: TrackingStatus;
  freshness: LocationFreshness;
  sourceKind: LocationSourceKind;
  currentLocationLabel: string;
  lastKnownLocationLabel: string;
  lastKnownAt: string;
  minutesSinceUpdate: number;
  speedKmph: number;
  heading: MovementHeading;
  x: number;
  y: number;
  estimatedArrival: string;
  routeDeviated: boolean;
  atWarehouseId: string | null;
  idleMinutes: number;
}

export type LocationHistoryEventType =
  | 'Movement'
  | 'Stop'
  | 'Idle'
  | 'Geofence entry'
  | 'Geofence exit'
  | 'Deviation'
  | 'Signal gap'
  | 'Breakdown';

export interface LocationHistoryPoint {
  id: string;
  timestamp: string;
  elapsedMinutes: number;
  x: number;
  y: number;
  speedKmph: number;
  locationLabel: string;
  eventType: LocationHistoryEventType;
  dataMissing?: boolean;
  exceptionNote?: string;
  geofenceId?: string;
  incidentId?: string;
}

export interface LocationHistory {
  id: string;
  workspaceId: string;
  vehicleId: string;
  vehicleReg: string;
  tripId: string;
  dateIso: string;
  movementDurationMin: number;
  idleDurationMin: number;
  points: LocationHistoryPoint[];
}

export interface TripPlayback {
  tripId: string;
  playing: boolean;
  currentIndex: number;
  speedMultiplier: 1 | 2 | 5 | 10;
}

export interface WarehouseArrival {
  id: string;
  workspaceId: string;
  warehouseId: string;
  warehouseName: string;
  vehicleId: string;
  vehicleReg: string;
  driverName: string;
  shipmentId: string;
  arrivalTimestamp: string;
  waitingMinutes: number;
  handlingStatus: 'Waiting' | 'Loading' | 'Unloading' | 'Done';
  conversationId: string;
}

export type TrackingSimulationSpeed = 1 | 2 | 4;

export type TrackingSimulationScenario =
  'corridor_flow' | 'salem_breakdown' | 'route_deviation' | 'stale_gps' | 'warehouse_detention';

export interface TrackingViewportState {
  zoom: number;
  panX: number;
  panY: number;
  fullscreen: boolean;
  showRoutes: boolean;
  showGeofences: boolean;
  showWarehouses: boolean;
  clusterMarkers: boolean;
}

export interface TrackingSimulationState {
  status: 'idle' | 'running' | 'paused';
  tick: number;
  speedMultiplier: TrackingSimulationSpeed;
  activeScenario: TrackingSimulationScenario;
  freshnessThresholdDelayedMin: number;
  freshnessThresholdStaleMin: number;
  followVehicleId: string | null;
}
