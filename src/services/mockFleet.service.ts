import type {
  DocumentStatus,
  Vehicle,
  VehicleDocument,
  WorkspaceRegion,
} from '@/types/fleet.types';
import type { MaintenanceRecord } from '@/types/maintenance.types';
import type { ControlTowerIncident } from '@/types/incident.types';
import type { VehicleAssignment } from '@/types/assignment.types';

export const REFERENCE_TODAY_ISO = '2026-12-16';

export interface FleetKPIs {
  totalVehicles: number;
  activeVehicles: number;
  availableVehicles: number;
  inTransitVehicles: number;
  underMaintenanceVehicles: number;
  breakdownVehicles: number;
  unassignedVehicles: number;
  utilizationPct: number;
}

export interface FleetToolResult {
  toolName: string;
  ok: boolean;
  simulated: true;
  message: string;
  data: Record<string, unknown>;
}

/**
 * Computes deterministic document expiry status against a reference date.
 * Note: Frontier simulation helper; does not verify regulatory compliance.
 */
export function calculateDocumentStatus(
  expiryDate: string,
  referenceDate: string = REFERENCE_TODAY_ISO,
): DocumentStatus {
  if (!expiryDate) return 'Missing';
  const refTime = new Date(`${referenceDate}T00:00:00Z`).getTime();
  const expTime = new Date(`${expiryDate}T00:00:00Z`).getTime();
  if (Number.isNaN(refTime) || Number.isNaN(expTime)) return 'Pending review';
  const diffDays = Math.ceil((expTime - refTime) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Expired';
  if (diffDays <= 30) return 'Expiring soon';
  return 'Valid';
}

export function calculateFleetKPIs(vehicles: ReadonlyArray<Vehicle>): FleetKPIs {
  const unarchived = vehicles.filter((v) => !v.archived);
  const totalVehicles = unarchived.length;
  const activeVehicles = unarchived.filter((v) => v.status !== 'Inactive').length;
  const availableVehicles = unarchived.filter((v) => v.status === 'Available').length;
  const inTransitVehicles = unarchived.filter((v) => v.status === 'In transit').length;
  const underMaintenanceVehicles = unarchived.filter(
    (v) => v.status === 'Under maintenance',
  ).length;
  const breakdownVehicles = unarchived.filter((v) => v.status === 'Breakdown reported').length;
  const unassignedVehicles = unarchived.filter(
    (v) => v.assignedDriverId === null && v.status !== 'Inactive',
  ).length;

  const deployedCount = unarchived.filter(
    (v) => v.status === 'Assigned' || v.status === 'In transit' || v.status === 'At warehouse',
  ).length;

  const utilizationPct =
    activeVehicles > 0 ? Math.round((deployedCount / activeVehicles) * 100) : 0;

  return {
    totalVehicles,
    activeVehicles,
    availableVehicles,
    inTransitVehicles,
    underMaintenanceVehicles,
    breakdownVehicles,
    unassignedVehicles,
    utilizationPct,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportVehiclesToCsv(
  vehicles: ReadonlyArray<Vehicle>,
  driverNameById: Readonly<Record<string, string>>,
): string {
  const headers = [
    'Vehicle ID',
    'Registration Number',
    'Vehicle Name',
    'Vehicle Type',
    'Assigned Driver',
    'Current Location',
    'Shipment Reference',
    'Ownership Type',
    'Status',
    'Odometer (km)',
    'Next Service Date',
    'Notice',
  ];

  const rows = vehicles.map((v) => [
    v.id,
    v.registrationNumber,
    v.displayName,
    v.vehicleType,
    v.assignedDriverId ? (driverNameById[v.assignedDriverId] ?? v.assignedDriverId) : 'Unassigned',
    v.currentLocation,
    v.currentShipmentId ?? 'None',
    v.ownershipType,
    v.status,
    v.odometerKm,
    v.nextServiceDate,
    'Simulated FleetVoice Demo Export',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function deriveFleetAnalytics(
  vehicles: ReadonlyArray<Vehicle>,
  maintenance: ReadonlyArray<MaintenanceRecord>,
  incidents: ReadonlyArray<ControlTowerIncident>,
  regionFilter: 'All Regions' | WorkspaceRegion = 'All Regions',
  typeFilter = 'All',
) {
  const filteredVehicles = vehicles.filter((v) => {
    if (v.archived) return false;
    if (regionFilter !== 'All Regions' && v.region !== regionFilter) return false;
    if (typeFilter !== 'All' && v.vehicleType !== typeFilter) return false;
    return true;
  });

  const vehicleIds = new Set(filteredVehicles.map((v) => v.id));
  const filteredMaint = maintenance.filter((m) => vehicleIds.has(m.vehicleId));

  const kpis = calculateFleetKPIs(filteredVehicles);
  const availabilityPct =
    kpis.activeVehicles > 0 ? Math.round((kpis.availableVehicles / kpis.activeVehicles) * 100) : 0;

  const statusCounts = new Map<string, number>();
  filteredVehicles.forEach((v) => {
    statusCounts.set(v.status, (statusCounts.get(v.status) ?? 0) + 1);
  });

  const maintByCategory = new Map<
    string,
    { category: string; count: number; estCostInr: number }
  >();
  filteredMaint.forEach((m) => {
    const existing = maintByCategory.get(m.category) ?? {
      category: m.category,
      count: 0,
      estCostInr: 0,
    };
    existing.count += 1;
    existing.estCostInr += m.finalCostInr ?? m.estimatedCostInr;
    maintByCategory.set(m.category, existing);
  });

  const vehicleRegs = new Set(filteredVehicles.map((v) => v.registrationNumber));
  const relatedBreakdowns = incidents.filter(
    (inc) => vehicleRegs.has(inc.vehicleRef) && inc.category === 'Vehicle breakdown',
  ).length;

  const totalEstimatedMaintCostInr = filteredMaint.reduce(
    (acc, m) => acc + (m.finalCostInr ?? m.estimatedCostInr),
    0,
  );

  return {
    utilizationPct: kpis.utilizationPct,
    availabilityPct,
    maintenanceFrequencyCount: filteredMaint.length,
    breakdownFrequencyCount: relatedBreakdowns + kpis.breakdownVehicles,
    totalEstimatedMaintCostInr,
    statusSeries: Array.from(statusCounts.entries()).map(([status, count]) => ({
      status,
      count,
    })),
    maintenanceCategorySeries: Array.from(maintByCategory.values()),
  };
}

export function getExpiringVehicleDocuments(
  docs: ReadonlyArray<VehicleDocument>,
): ReadonlyArray<VehicleDocument> {
  return docs.filter((d) => {
    const st = calculateDocumentStatus(d.expiryDate);
    return st === 'Expired' || st === 'Expiring soon';
  });
}

// Simulated Voice AI business tools for Fleet domain (Section 17)
export function executeVehicleBusinessTool(
  toolName:
    | 'get_vehicle_details'
    | 'get_vehicle_status'
    | 'get_available_vehicles'
    | 'get_vehicle_assignment'
    | 'get_vehicle_maintenance_status',
  input: {
    vehicleReg?: string;
    region?: string;
  },
  context: {
    vehicles: ReadonlyArray<Vehicle>;
    assignments: ReadonlyArray<VehicleAssignment>;
    maintenance: ReadonlyArray<MaintenanceRecord>;
  },
): FleetToolResult {
  if (toolName === 'get_available_vehicles') {
    const matches = context.vehicles.filter(
      (v) =>
        !v.archived &&
        v.status === 'Available' &&
        (!input.region || input.region === 'All Regions' || v.region === input.region),
    );
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Found ${matches.length} available simulated vehicle(s).`,
      data: {
        count: matches.length,
        vehicles: matches.map((v) => ({
          id: v.id,
          registrationNumber: v.registrationNumber,
          vehicleType: v.vehicleType,
          homeDepot: v.homeDepot,
          region: v.region,
          loadCapacity: `${v.loadCapacity} ${v.capacityUnit}`,
        })),
      },
    };
  }

  const regQuery = (input.vehicleReg ?? '').trim().toUpperCase();
  if (!regQuery) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: 'Input validation error: vehicleReg is required.',
      data: { error: 'MISSING_VEHICLE_REG' },
    };
  }

  const vehicle = context.vehicles.find(
    (v) => !v.archived && v.registrationNumber.toUpperCase() === regQuery,
  );
  if (!vehicle) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: `No vehicle found matching ${regQuery} in active workspace.`,
      data: { error: 'VEHICLE_NOT_FOUND', vehicleReg: regQuery },
    };
  }

  if (toolName === 'get_vehicle_details') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Retrieved vehicle profile for ${vehicle.registrationNumber}.`,
      data: {
        id: vehicle.id,
        registrationNumber: vehicle.registrationNumber,
        displayName: vehicle.displayName,
        vehicleType: vehicle.vehicleType,
        homeDepot: vehicle.homeDepot,
        requiredLicenseCategory: vehicle.requiredLicenseCategory,
        odometerKm: vehicle.odometerKm,
      },
    };
  }

  if (toolName === 'get_vehicle_status') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Vehicle ${vehicle.registrationNumber} status is ${vehicle.status}.`,
      data: {
        registrationNumber: vehicle.registrationNumber,
        status: vehicle.status,
        currentLocation: vehicle.currentLocation,
        currentShipmentId: vehicle.currentShipmentId,
      },
    };
  }

  if (toolName === 'get_vehicle_assignment') {
    const active = context.assignments.find(
      (a) => a.vehicleId === vehicle.id && a.status === 'Active',
    );
    return {
      toolName,
      ok: true,
      simulated: true,
      message: active
        ? `Assigned to ${active.driverName} (${active.id}).`
        : 'Vehicle currently has no active driver assignment.',
      data: active
        ? {
            assignmentId: active.id,
            driverId: active.driverId,
            driverName: active.driverName,
            startDate: active.startDate,
            expectedEndDate: active.expectedEndDate,
          }
        : { assignmentId: null },
    };
  }

  const maintList = context.maintenance.filter((m) => m.vehicleId === vehicle.id);
  const openMaint = maintList.filter(
    (m) => m.status === 'Scheduled' || m.status === 'In progress' || m.status === 'Overdue',
  );
  return {
    toolName,
    ok: true,
    simulated: true,
    message: `Found ${openMaint.length} active/scheduled maintenance item(s) for ${vehicle.registrationNumber}.`,
    data: {
      vehicleStatus: vehicle.status,
      nextServiceDate: vehicle.nextServiceDate,
      openMaintenanceCount: openMaint.length,
      items: openMaint.map((m) => ({
        id: m.id,
        category: m.category,
        status: m.status,
        scheduledDate: m.scheduledDate,
        operatorRoadworthyReviewed: m.operatorRoadworthyReviewed,
      })),
    },
  };
}
