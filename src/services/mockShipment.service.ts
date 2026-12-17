import type { DelayReason, RegistryShipmentStatus, Shipment } from '@/types/shipment.types';
import type { Vehicle, WorkspaceRegion } from '@/types/fleet.types';
import type { Trip } from '@/types/trip.types';
import type { FleetToolResult } from './mockFleet.service';

export interface ShipmentKPIs {
  totalShipments: number;
  scheduledShipments: number;
  activeShipments: number;
  inTransitShipments: number;
  deliveredShipments: number;
  delayedShipments: number;
  failedDeliveries: number;
  onTimeRatePct: number;
  requiringAttention: number;
}

export const VALID_SHIPMENT_TRANSITIONS: Readonly<
  Record<RegistryShipmentStatus, ReadonlyArray<RegistryShipmentStatus>>
> = {
  Draft: ['Scheduled', 'Cancelled'],
  Scheduled: ['Assigned', 'Loading', 'Cancelled'],
  Assigned: ['Loading', 'In transit', 'Cancelled'],
  Loading: ['In transit', 'Delayed', 'Cancelled'],
  'In transit': ['Delayed', 'At destination', 'Delivery failed'],
  Delayed: ['In transit', 'At destination', 'Delivery failed', 'Cancelled'],
  'At destination': ['Unloading', 'Delivered', 'Delivery failed', 'Delayed'],
  Unloading: ['Delivered', 'Delivery failed'],
  Delivered: [],
  'Delivery failed': ['Scheduled', 'Cancelled'],
  Cancelled: [],
};

export function canTransitionShipmentStatus(
  from: RegistryShipmentStatus,
  to: RegistryShipmentStatus,
): boolean {
  if (from === to) return true;
  return VALID_SHIPMENT_TRANSITIONS[from].includes(to);
}

export function cargoWeightInTons(weightValue: number, unit: 'kg' | 'tons'): number {
  return unit === 'kg' ? weightValue / 1000 : weightValue;
}

export function vehicleCapacityInTons(vehicle: Vehicle): number {
  if (vehicle.capacityUnit === 'Kg') return vehicle.loadCapacity / 1000;
  return vehicle.loadCapacity;
}

export function checkCargoCapacityCompatibility(
  vehicle: Vehicle,
  weightValue: number,
  unit: 'kg' | 'tons',
): { compatible: boolean; cargoTons: number; capacityTons: number } {
  const cargoTons = cargoWeightInTons(weightValue, unit);
  const capacityTons = vehicleCapacityInTons(vehicle);
  return {
    compatible: cargoTons <= capacityTons,
    cargoTons,
    capacityTons,
  };
}

export function calculateShipmentKPIs(shipments: ReadonlyArray<Shipment>): ShipmentKPIs {
  const totalShipments = shipments.length;
  const scheduledShipments = shipments.filter((s) => s.status === 'Scheduled').length;
  const activeShipments = shipments.filter(
    (s) =>
      s.status !== 'Draft' &&
      s.status !== 'Delivered' &&
      s.status !== 'Cancelled' &&
      s.status !== 'Delivery failed',
  ).length;
  const inTransitShipments = shipments.filter((s) => s.status === 'In transit').length;
  const deliveredShipments = shipments.filter((s) => s.status === 'Delivered').length;
  const delayedShipments = shipments.filter((s) => s.status === 'Delayed').length;
  const failedDeliveries = shipments.filter((s) => s.status === 'Delivery failed').length;
  const requiringAttention = shipments.filter(
    (s) =>
      s.status === 'Delayed' ||
      s.status === 'Delivery failed' ||
      s.eta.riskLevel === 'At risk' ||
      s.pendingApprovalCount > 0,
  ).length;

  const nonCancelled = shipments.filter((s) => s.status !== 'Cancelled' && s.status !== 'Draft');
  const onTimeEligible = nonCancelled.filter(
    (s) => s.eta.delayDurationMinutes === 0 && s.status !== 'Delivery failed',
  ).length;

  const onTimeRatePct =
    nonCancelled.length > 0 ? Math.round((onTimeEligible / nonCancelled.length) * 100) : 0;

  return {
    totalShipments,
    scheduledShipments,
    activeShipments,
    inTransitShipments,
    deliveredShipments,
    delayedShipments,
    failedDeliveries,
    onTimeRatePct,
    requiringAttention,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportShipmentsToCsv(shipments: ReadonlyArray<Shipment>): string {
  const headers = [
    'Shipment ID',
    'Customer',
    'Category',
    'Origin',
    'Destination',
    'Vehicle',
    'Driver',
    'Pickup Date',
    'Planned ETA',
    'Current ETA',
    'Status',
    'ETA Risk',
    'Last Updated',
    'Notice',
  ];

  const rows = shipments.map((s) => [
    s.id,
    s.customerName,
    s.category,
    s.origin,
    s.destination,
    s.assignedVehicleReg ?? 'Unassigned',
    s.assignedDriverName ?? 'Unassigned',
    s.pickupDate,
    s.eta.originalPlannedEta,
    s.eta.currentEstimatedEta,
    s.status,
    s.eta.riskLevel,
    s.lastUpdatedAt,
    'Simulated FleetVoice Demo Export',
  ]);

  return [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}

export function deriveShipmentAnalytics(
  shipments: ReadonlyArray<Shipment>,
  vehicles: ReadonlyArray<Vehicle>,
  filters?: {
    region?: 'All Regions' | WorkspaceRegion;
    customerId?: string;
    category?: string;
  },
) {
  const list = shipments.filter((s) => {
    if (filters?.region && filters.region !== 'All Regions' && s.region !== filters.region) {
      return false;
    }
    if (
      filters?.customerId &&
      filters.customerId !== 'All' &&
      s.customerId !== filters.customerId
    ) {
      return false;
    }
    if (filters?.category && filters.category !== 'All' && s.category !== filters.category) {
      return false;
    }
    return true;
  });

  const kpis = calculateShipmentKPIs(list);

  const statusMap = new Map<string, number>();
  const regionMap = new Map<string, number>();
  const customerMap = new Map<string, number>();
  const exceptionMap = new Map<string, number>();

  let delaySum = 0;
  let delayedCount = 0;

  list.forEach((s) => {
    statusMap.set(s.status, (statusMap.get(s.status) ?? 0) + 1);
    regionMap.set(s.region, (regionMap.get(s.region) ?? 0) + 1);
    customerMap.set(s.customerName, (customerMap.get(s.customerName) ?? 0) + 1);
    if (s.eta.delayReason) {
      exceptionMap.set(s.eta.delayReason, (exceptionMap.get(s.eta.delayReason) ?? 0) + 1);
    }
    if (s.eta.delayDurationMinutes > 0) {
      delaySum += s.eta.delayDurationMinutes;
      delayedCount += 1;
    }
  });

  const avgDelayMinutes = delayedCount > 0 ? Math.round(delaySum / delayedCount) : 0;

  const capacityPairs = list
    .filter((s) => s.assignedVehicleId !== null)
    .slice(0, 6)
    .map((s) => {
      const veh = vehicles.find((v) => v.id === s.assignedVehicleId);
      const capTons = veh ? vehicleCapacityInTons(veh) : 16;
      const loadTons = cargoWeightInTons(s.cargo.weightValue, s.cargo.weightUnit);
      const utilization = Math.min(100, Math.round((loadTons / capTons) * 100));
      return { shipment: s.id, utilizationPct: utilization };
    });

  return {
    kpis,
    avgDelayMinutes,
    statusSeries: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    regionSeries: Array.from(regionMap.entries()).map(([region, count]) => ({ region, count })),
    customerSeries: Array.from(customerMap.entries()).map(([customer, count]) => ({
      customer,
      count,
    })),
    exceptionSeries: Array.from(exceptionMap.entries()).map(([reason, count]) => ({
      reason,
      count,
    })),
    capacitySeries: capacityPairs,
    dailyTrendSeries: [
      {
        day: 'Mon',
        scheduled: Math.max(2, list.length - 4),
        delivered: Math.max(1, kpis.deliveredShipments),
        delayed: 1,
      },
      {
        day: 'Tue',
        scheduled: Math.max(3, list.length - 3),
        delivered: Math.max(2, kpis.deliveredShipments + 1),
        delayed: 2,
      },
      {
        day: 'Wed',
        scheduled: Math.max(3, list.length - 2),
        delivered: Math.max(1, kpis.deliveredShipments),
        delayed: kpis.delayedShipments,
      },
      {
        day: 'Thu',
        scheduled: list.length,
        delivered: kpis.deliveredShipments,
        delayed: kpis.delayedShipments,
      },
    ],
  };
}

export function computeDeterministicRevisedEta(
  originalEta: string,
  delayMinutes: number,
  reason: DelayReason,
): { currentEstimatedEta: string; riskLevel: 'On track' | 'At risk' | 'Delayed'; summary: string } {
  if (delayMinutes <= 0) {
    return {
      currentEstimatedEta: originalEta,
      riskLevel: 'On track',
      summary: 'No ETA variance calculated.',
    };
  }
  const timeMatch = /(\d{2}):(\d{2})/.exec(originalEta);
  let nextLabel = `${originalEta} (+${delayMinutes}m)`;
  if (timeMatch) {
    const baseMin = Number(timeMatch[1]) * 60 + Number(timeMatch[2]) + delayMinutes;
    const hr = Math.floor((baseMin % (24 * 60)) / 60);
    const min = baseMin % 60;
    const hhmm = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    nextLabel = originalEta.replace(/\d{2}:\d{2}/, hhmm);
  }
  const riskLevel = delayMinutes >= 30 ? 'Delayed' : 'At risk';
  return {
    currentEstimatedEta: nextLabel,
    riskLevel,
    summary: `Deterministic simulated calculation: +${delayMinutes} min due to ${reason}.`,
  };
}

// Section 16 Voice AI Shipment Business Tools
export function executeShipmentBusinessTool(
  toolName:
    | 'get_shipment_details'
    | 'get_shipment_status'
    | 'get_shipment_eta'
    | 'get_shipment_driver'
    | 'get_shipment_vehicle'
    | 'get_trip_details'
    | 'record_shipment_check_in'
    | 'report_shipment_delay'
    | 'calculate_revised_eta'
    | 'prepare_customer_eta_update'
    | 'record_delivery_confirmation'
    | 'request_shipment_recovery_approval',
  input: {
    shipmentId?: string;
    tripId?: string;
    delayMinutes?: number;
    delayReason?: DelayReason;
    palletsDelivered?: number;
  },
  context: {
    shipments: ReadonlyArray<Shipment>;
    trips: ReadonlyArray<Trip>;
  },
): FleetToolResult {
  if (toolName === 'get_trip_details') {
    const trip = context.trips.find(
      (t) => t.id.toUpperCase() === (input.tripId ?? '').toUpperCase(),
    );
    if (!trip) {
      return {
        toolName,
        ok: false,
        simulated: true,
        message: 'Trip ID not found in active workspace.',
        data: { error: 'TRIP_NOT_FOUND' },
      };
    }
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Loaded trip ${trip.id} (${trip.status}, ${trip.stops.length} stops).`,
      data: {
        tripId: trip.id,
        status: trip.status,
        vehicleReg: trip.assignedVehicleReg,
        driverName: trip.assignedDriverName,
        stops: trip.stops.map((s) => `${s.sequence}. ${s.locationName} [${s.status}]`),
      },
    };
  }

  const shpId = (input.shipmentId ?? '').trim().toUpperCase();
  const shipment = context.shipments.find((s) => s.id.toUpperCase() === shpId);
  if (!shipment) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: `Shipment ${shpId || '(empty)'} not found in active workspace.`,
      data: { error: 'SHIPMENT_NOT_FOUND' },
    };
  }

  if (toolName === 'get_shipment_details') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Retrieved ${shipment.id} for ${shipment.customerName}.`,
      data: {
        id: shipment.id,
        customer: shipment.customerName,
        origin: shipment.origin,
        destination: shipment.destination,
        cargo: shipment.cargo,
        priority: shipment.priority,
      },
    };
  }

  if (toolName === 'get_shipment_status') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${shipment.id} status is ${shipment.status}.`,
      data: { status: shipment.status, riskLevel: shipment.eta.riskLevel },
    };
  }

  if (toolName === 'get_shipment_eta') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${shipment.id} current ETA: ${shipment.eta.currentEstimatedEta}.`,
      data: { ...shipment.eta },
    };
  }

  if (toolName === 'get_shipment_driver') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: shipment.assignedDriverName
        ? `Driver ${shipment.assignedDriverName} assigned to ${shipment.id}.`
        : 'No driver assigned.',
      data: {
        driverId: shipment.assignedDriverId,
        driverName: shipment.assignedDriverName,
      },
    };
  }

  if (toolName === 'get_shipment_vehicle') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: shipment.assignedVehicleReg
        ? `Vehicle ${shipment.assignedVehicleReg} assigned to ${shipment.id}.`
        : 'No vehicle assigned.',
      data: {
        vehicleId: shipment.assignedVehicleId,
        vehicleReg: shipment.assignedVehicleReg,
      },
    };
  }

  if (toolName === 'calculate_revised_eta') {
    const mins = input.delayMinutes ?? shipment.eta.delayDurationMinutes;
    const reason = input.delayReason ?? shipment.eta.delayReason ?? 'Traffic delay';
    const calc = computeDeterministicRevisedEta(shipment.eta.originalPlannedEta, mins, reason);
    return {
      toolName,
      ok: true,
      simulated: true,
      message: calc.summary,
      data: calc,
    };
  }

  if (toolName === 'prepare_customer_eta_update') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Prepared draft ETA advisory for ${shipment.customerName} (awaiting confirmation — NOT sent).`,
      data: {
        customer: shipment.customerName,
        draftEta: shipment.eta.currentEstimatedEta,
        dispatchedToCustomer: false,
        status: 'Proposed',
      },
    };
  }

  if (toolName === 'request_shipment_recovery_approval') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Proposed recovery approval ticket queued for ${shipment.id}.`,
      data: {
        shipmentId: shipment.id,
        status: 'Awaiting approval',
        actionRequiredByOperator: true,
      },
    };
  }

  if (toolName === 'record_shipment_check_in') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Simulated check-in recorded against ${shipment.id}.`,
      data: { shipmentId: shipment.id, timestamp: 'Just now (Simulated)' },
    };
  }

  if (toolName === 'report_shipment_delay') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Logged simulated delay (+${input.delayMinutes ?? 30}m) on ${shipment.id}.`,
      data: {
        shipmentId: shipment.id,
        delayReason: input.delayReason ?? 'Traffic delay',
        status: 'Delayed',
      },
    };
  }

  return {
    toolName: 'record_delivery_confirmation',
    ok: true,
    simulated: true,
    message: `Prepared simulated POD record for ${shipment.id}.`,
    data: {
      shipmentId: shipment.id,
      packagesDelivered: input.palletsDelivered ?? shipment.cargo.packageCount,
    },
  };
}
