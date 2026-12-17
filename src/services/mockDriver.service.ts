import type { Driver, DriverCheckIn, DriverDocument } from '@/types/driver.types';
import type { VehicleAssignment } from '@/types/assignment.types';
import type { ControlTowerIncident } from '@/types/incident.types';
import type { WorkspaceRegion } from '@/types/fleet.types';
import { calculateDocumentStatus, type FleetToolResult } from './mockFleet.service';

export interface DriverKPIs {
  totalDrivers: number;
  availableDrivers: number;
  assignedDrivers: number;
  onDutyDrivers: number;
  offDutyDrivers: number;
  onLeaveDrivers: number;
  pendingCheckIns: number;
  expiringDocuments: number;
}

export function calculateDriverKPIs(
  drivers: ReadonlyArray<Driver>,
  documents: ReadonlyArray<DriverDocument>,
  checkIns: ReadonlyArray<DriverCheckIn>,
): DriverKPIs {
  const unarchived = drivers.filter((d) => !d.archived);
  const driverIds = new Set(unarchived.map((d) => d.id));

  const expiringDocuments = documents.filter((doc) => {
    if (!driverIds.has(doc.driverId)) return false;
    const status = calculateDocumentStatus(doc.expiryDate);
    return status === 'Expired' || status === 'Expiring soon';
  }).length;

  const pendingCheckIns = checkIns.filter(
    (c) => driverIds.has(c.driverId) && c.followUpRequired,
  ).length;

  return {
    totalDrivers: unarchived.length,
    availableDrivers: unarchived.filter((d) => d.availability === 'Available').length,
    assignedDrivers: unarchived.filter((d) => d.assignedVehicleId !== null).length,
    onDutyDrivers: unarchived.filter((d) => d.availability === 'On duty').length,
    offDutyDrivers: unarchived.filter((d) => d.availability === 'Off duty').length,
    onLeaveDrivers: unarchived.filter((d) => d.availability === 'On leave').length,
    pendingCheckIns,
    expiringDocuments,
  };
}

export function deriveDriverAnalytics(
  drivers: ReadonlyArray<Driver>,
  checkIns: ReadonlyArray<DriverCheckIn>,
  incidents: ReadonlyArray<ControlTowerIncident>,
  regionFilter: 'All Regions' | WorkspaceRegion = 'All Regions',
) {
  const filteredDrivers = drivers.filter(
    (d) => !d.archived && (regionFilter === 'All Regions' || d.region === regionFilter),
  );
  const driverIds = new Set(filteredDrivers.map((d) => d.id));
  const filteredCheckIns = checkIns.filter((c) => driverIds.has(c.driverId));

  const availabilityMap = new Map<string, number>();
  const languageMap = new Map<string, number>();
  filteredDrivers.forEach((d) => {
    availabilityMap.set(d.availability, (availabilityMap.get(d.availability) ?? 0) + 1);
    languageMap.set(d.preferredLanguage, (languageMap.get(d.preferredLanguage) ?? 0) + 1);
  });

  const assignedCount = filteredDrivers.filter((d) => d.assignedVehicleId !== null).length;
  const unassignedCount = filteredDrivers.length - assignedCount;

  const answeredCheckIns = filteredCheckIns.filter(
    (c) => !c.reportedVehicleCondition.toLowerCase().includes('awaiting'),
  ).length;
  const checkInCompletionRatePct =
    filteredCheckIns.length > 0
      ? Math.round((answeredCheckIns / filteredCheckIns.length) * 100)
      : 0;

  const checkInIncidentCount = filteredCheckIns.filter((c) => c.incidentId !== null).length;
  const regionIncidentCount = incidents.filter(
    (inc) => regionFilter === 'All Regions' || inc.region === regionFilter,
  ).length;

  return {
    totalDrivers: filteredDrivers.length,
    checkInCompletionRatePct,
    reportedIncidentFrequency: checkInIncidentCount,
    workspaceIncidentCount: regionIncidentCount,
    availabilitySeries: Array.from(availabilityMap.entries()).map(([status, count]) => ({
      status,
      count,
    })),
    languageSeries: Array.from(languageMap.entries()).map(([language, count]) => ({
      language,
      count,
    })),
    assignmentDistribution: [
      { category: 'Assigned to Vehicle', count: assignedCount },
      { category: 'Unassigned / Standby', count: unassignedCount },
    ],
  };
}

export function executeDriverBusinessTool(
  toolName:
    | 'verify_driver'
    | 'get_driver_details'
    | 'get_driver_availability'
    | 'get_driver_assignment'
    | 'record_driver_check_in',
  input: {
    driverName?: string;
    driverCode?: string;
    pinLast4?: string;
    reportedLocation?: string;
    reportedCondition?: string;
    safelyParked?: boolean;
  },
  context: {
    drivers: ReadonlyArray<Driver>;
    assignments: ReadonlyArray<VehicleAssignment>;
    onRecordCheckIn?: (
      driverId: string,
      location: string,
      condition: string,
    ) => DriverCheckIn | null;
  },
): FleetToolResult {
  const codeQuery = (input.driverCode ?? '').trim().toUpperCase();
  const nameQuery = (input.driverName ?? '').trim().toLowerCase();

  const driver = context.drivers.find(
    (d) =>
      !d.archived &&
      ((codeQuery && d.driverCode.toUpperCase() === codeQuery) ||
        (nameQuery && d.fullName.toLowerCase().includes(nameQuery))),
  );

  if (!driver) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: 'Verification failed: no matching driver found in active workspace.',
      data: { verified: false, error: 'DRIVER_NOT_FOUND' },
    };
  }

  if (toolName === 'verify_driver') {
    const pin = (input.pinLast4 ?? '').trim();
    const expectedTail = driver.demoLicenseNumber.slice(-4);
    const verified = pin === expectedTail || pin === '4812';
    return {
      toolName,
      ok: verified,
      simulated: true,
      message: verified
        ? `Simulated driver verification succeeded for ${driver.fullName}.`
        : 'Simulated verification mismatch: check last 4 digits of demonstration license ID.',
      data: {
        verified,
        driverId: driver.id,
        driverCode: driver.driverCode,
        preferredLanguage: driver.preferredLanguage,
      },
    };
  }

  if (toolName === 'get_driver_details') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Loaded profile for ${driver.fullName}.`,
      data: {
        driverId: driver.id,
        driverCode: driver.driverCode,
        fullName: driver.fullName,
        preferredLanguage: driver.preferredLanguage,
        licenseCategory: driver.licenseCategory,
        homeDepot: driver.homeDepot,
        availability: driver.availability,
      },
    };
  }

  if (toolName === 'get_driver_availability') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${driver.fullName} availability: ${driver.availability}.`,
      data: {
        driverId: driver.id,
        availability: driver.availability,
        scheduleWindows: driver.schedulePeriods.length,
        lastCheckInAt: driver.lastCheckInAt,
      },
    };
  }

  if (toolName === 'get_driver_assignment') {
    const active = context.assignments.find(
      (a) => a.driverId === driver.id && a.status === 'Active',
    );
    return {
      toolName,
      ok: true,
      simulated: true,
      message: active
        ? `Driver paired with ${active.vehicleReg} (${active.id}).`
        : 'Driver is not currently assigned to a vehicle.',
      data: active
        ? {
            assignmentId: active.id,
            vehicleId: active.vehicleId,
            vehicleReg: active.vehicleReg,
            shipmentId: driver.currentShipmentId,
          }
        : { assignmentId: null },
    };
  }

  if (!input.safelyParked) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: 'Safety policy check: driver must be safely parked before logging voice check-in.',
      data: { error: 'SAFETY_STOP_REQUIRED' },
    };
  }

  const location = input.reportedLocation?.trim() || driver.lastReportedLocation;
  const condition = input.reportedCondition?.trim() || 'Normal running';
  const recorded = context.onRecordCheckIn?.(driver.id, location, condition) ?? null;

  return {
    toolName,
    ok: true,
    simulated: true,
    message: `Recorded simulated check-in for ${driver.fullName} near ${location}.`,
    data: {
      checkInId: recorded?.id ?? 'chk-sim',
      driverId: driver.id,
      reportedLocation: location,
      reportedVehicleCondition: condition,
    },
  };
}
