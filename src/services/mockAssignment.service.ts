import type { RequiredLicenseCategory, Vehicle, VehicleDocument } from '@/types/fleet.types';
import type { Driver, DriverDocument } from '@/types/driver.types';
import type {
  AssignmentValidationIssue,
  AssignmentValidationResult,
  VehicleAssignment,
} from '@/types/assignment.types';
import { calculateDocumentStatus, type FleetToolResult } from './mockFleet.service';

export function isLicenseCompatible(
  driverLicense: RequiredLicenseCategory,
  vehicleRequirement: RequiredLicenseCategory,
): boolean {
  if (vehicleRequirement === 'LMV') return true;
  if (vehicleRequirement === 'HMV') {
    return (
      driverLicense === 'HMV' ||
      driverLicense === 'Hazmat-Trailer' ||
      driverLicense === 'Reefer-Certified'
    );
  }
  return driverLicense === vehicleRequirement;
}

export function validateVehicleAssignment(params: {
  vehicle: Vehicle;
  driver: Driver;
  assignments: ReadonlyArray<VehicleAssignment>;
  vehicleDocuments: ReadonlyArray<VehicleDocument>;
  driverDocuments: ReadonlyArray<DriverDocument>;
}): AssignmentValidationResult {
  const { vehicle, driver, assignments, vehicleDocuments, driverDocuments } = params;
  const issues: AssignmentValidationIssue[] = [];

  if (vehicle.archived || vehicle.status === 'Inactive') {
    issues.push({
      code: 'VEHICLE_UNAVAILABLE',
      severity: 'blocking',
      message: `Vehicle ${vehicle.registrationNumber} is inactive or archived and cannot be assigned.`,
    });
  }

  if (vehicle.status === 'Under maintenance' || vehicle.status === 'Breakdown reported') {
    issues.push({
      code: 'VEHICLE_MAINTENANCE',
      severity: 'blocking',
      message: `Vehicle ${vehicle.registrationNumber} is in "${vehicle.status}" state and requires operator review before dispatch.`,
    });
  }

  if (
    driver.archived ||
    driver.availability === 'On leave' ||
    driver.availability === 'Unavailable' ||
    driver.availability === 'Inactive'
  ) {
    issues.push({
      code: 'DRIVER_UNAVAILABLE',
      severity: 'blocking',
      message: `Driver ${driver.fullName} is currently "${driver.availability}" and unavailable for vehicle assignment.`,
    });
  }

  if (!isLicenseCompatible(driver.licenseCategory, vehicle.requiredLicenseCategory)) {
    issues.push({
      code: 'LICENSE_MISMATCH',
      severity: 'blocking',
      message: `License incompatibility: ${vehicle.registrationNumber} requires ${vehicle.requiredLicenseCategory}, but ${driver.fullName} holds ${driver.licenseCategory}.`,
    });
  }

  const expiredVehicleDocs = vehicleDocuments.filter(
    (doc) => doc.vehicleId === vehicle.id && calculateDocumentStatus(doc.expiryDate) === 'Expired',
  );
  const expiredDriverDocs = driverDocuments.filter(
    (doc) => doc.driverId === driver.id && calculateDocumentStatus(doc.expiryDate) === 'Expired',
  );

  if (expiredVehicleDocs.length > 0 || expiredDriverDocs.length > 0) {
    const labels = [
      ...expiredVehicleDocs.map((d) => `${vehicle.registrationNumber} ${d.documentType}`),
      ...expiredDriverDocs.map((d) => `${driver.fullName} ${d.documentType}`),
    ];
    issues.push({
      code: 'EXPIRED_DOCUMENTS',
      severity: 'blocking',
      message: `Expired mandatory document metadata: ${labels.join(', ')}. Update document dates before assigning.`,
    });
  }

  const activeVehicleAssignment = assignments.find(
    (a) => a.vehicleId === vehicle.id && a.status === 'Active' && a.driverId !== driver.id,
  );
  if (activeVehicleAssignment) {
    issues.push({
      code: 'EXISTING_ASSIGNMENT_CONFLICT',
      severity: 'overrideable',
      message: `Vehicle ${vehicle.registrationNumber} is currently assigned to ${activeVehicleAssignment.driverName}. Confirming will end the previous assignment.`,
    });
  }

  const activeDriverAssignment = assignments.find(
    (a) => a.driverId === driver.id && a.status === 'Active' && a.vehicleId !== vehicle.id,
  );
  if (activeDriverAssignment) {
    issues.push({
      code: 'EXISTING_ASSIGNMENT_CONFLICT',
      severity: 'overrideable',
      message: `Driver ${driver.fullName} is currently assigned to ${activeDriverAssignment.vehicleReg}. Confirming will reassign them cleanly.`,
    });
  }

  if (vehicle.currentShipmentId) {
    issues.push({
      code: 'ACTIVE_SHIPMENT_CONFLICT',
      severity: 'overrideable',
      message: `Vehicle ${vehicle.registrationNumber} is carrying simulated shipment ${vehicle.currentShipmentId}. Confirm operator handover before reassigning.`,
    });
  }

  const hasBlockingIssues = issues.some((i) => i.severity === 'blocking');
  const requiresReplaceConfirmation =
    !hasBlockingIssues && issues.some((i) => i.severity === 'overrideable');

  return {
    canProceedWithoutConfirmation: !hasBlockingIssues && !requiresReplaceConfirmation,
    hasBlockingIssues,
    requiresReplaceConfirmation,
    issues,
  };
}

export function executeAssignmentBusinessTool(
  toolName: 'prepare_vehicle_assignment' | 'request_assignment_approval' | 'update_mock_assignment',
  input: {
    vehicleReg?: string;
    driverCode?: string;
    reason?: string;
  },
  context: {
    vehicles: ReadonlyArray<Vehicle>;
    drivers: ReadonlyArray<Driver>;
    assignments: ReadonlyArray<VehicleAssignment>;
    vehicleDocuments: ReadonlyArray<VehicleDocument>;
    driverDocuments: ReadonlyArray<DriverDocument>;
  },
): FleetToolResult {
  const reg = (input.vehicleReg ?? '').trim().toUpperCase();
  const code = (input.driverCode ?? '').trim().toUpperCase();

  const vehicle = context.vehicles.find(
    (v) => !v.archived && v.registrationNumber.toUpperCase() === reg,
  );
  const driver = context.drivers.find((d) => !d.archived && d.driverCode.toUpperCase() === code);

  if (!vehicle || !driver) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: 'Validation failed: provide valid vehicleReg and driverCode in active workspace.',
      data: { error: 'ENTITY_NOT_FOUND', vehicleReg: reg, driverCode: code },
    };
  }

  const validation = validateVehicleAssignment({
    vehicle,
    driver,
    assignments: context.assignments,
    vehicleDocuments: context.vehicleDocuments,
    driverDocuments: context.driverDocuments,
  });

  if (toolName === 'prepare_vehicle_assignment') {
    return {
      toolName,
      ok: !validation.hasBlockingIssues,
      simulated: true,
      message: validation.hasBlockingIssues
        ? validation.issues.map((i) => i.message).join(' ')
        : `Prepared simulated assignment pairing ${vehicle.registrationNumber} with ${driver.fullName}.`,
      data: {
        readyForApproval: !validation.hasBlockingIssues,
        requiresReplaceConfirmation: validation.requiresReplaceConfirmation,
        issues: validation.issues,
      },
    };
  }

  if (toolName === 'request_assignment_approval') {
    return {
      toolName,
      ok: !validation.hasBlockingIssues,
      simulated: true,
      message: validation.hasBlockingIssues
        ? 'Cannot request approval while blocking vehicle/driver checks exist.'
        : `Created simulated approval draft for pairing ${vehicle.registrationNumber} and ${driver.fullName}.`,
      data: {
        approvalRequired: true,
        status: 'Awaiting approval',
        reason: input.reason ?? 'Operational vehicle swap',
      },
    };
  }

  return {
    toolName,
    ok: !validation.hasBlockingIssues,
    simulated: true,
    message: validation.hasBlockingIssues
      ? 'Blocked by license, document expiry, or maintenance checks.'
      : `Simulated assignment update validated cleanly (human confirmation required in UI to apply).`,
    data: {
      validated: !validation.hasBlockingIssues,
      requiresHumanConfirmation: true,
    },
  };
}
