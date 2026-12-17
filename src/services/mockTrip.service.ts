import type { Driver, DriverDocument } from '@/types/driver.types';
import type { Vehicle, VehicleDocument } from '@/types/fleet.types';
import type { Shipment } from '@/types/shipment.types';
import type { Trip, TripStop } from '@/types/trip.types';
import { calculateDocumentStatus } from './mockFleet.service';
import { isLicenseCompatible } from './mockAssignment.service';
import { cargoWeightInTons, vehicleCapacityInTons } from './mockShipment.service';

export interface TripDispatchValidationResult {
  valid: boolean;
  blockingErrors: string[];
  warnings: string[];
}

export function validateTripDispatch(params: {
  tripIdBeingEdited?: string;
  vehicle: Vehicle | null;
  driver: Driver | null;
  associatedShipments: ReadonlyArray<Shipment>;
  existingTrips: ReadonlyArray<Trip>;
  vehicleDocuments: ReadonlyArray<VehicleDocument>;
  driverDocuments: ReadonlyArray<DriverDocument>;
}): TripDispatchValidationResult {
  const {
    tripIdBeingEdited,
    vehicle,
    driver,
    associatedShipments,
    existingTrips,
    vehicleDocuments,
    driverDocuments,
  } = params;
  const blockingErrors: string[] = [];
  const warnings: string[] = [];

  if (vehicle) {
    if (vehicle.archived || vehicle.status === 'Inactive') {
      blockingErrors.push(`Vehicle ${vehicle.registrationNumber} is inactive or archived.`);
    }
    if (vehicle.status === 'Under maintenance' || vehicle.status === 'Breakdown reported') {
      blockingErrors.push(
        `Vehicle ${vehicle.registrationNumber} is in "${vehicle.status}" state and cannot take new dispatches.`,
      );
    }

    const expiredVehicleDocs = vehicleDocuments.filter(
      (doc) =>
        doc.vehicleId === vehicle.id && calculateDocumentStatus(doc.expiryDate) === 'Expired',
    );
    if (expiredVehicleDocs.length > 0) {
      blockingErrors.push(
        `Vehicle ${vehicle.registrationNumber} has expired document(s): ${expiredVehicleDocs
          .map((d) => d.documentType)
          .join(', ')}.`,
      );
    }

    const conflictingTrip = existingTrips.find(
      (t) =>
        t.id !== tripIdBeingEdited &&
        t.assignedVehicleId === vehicle.id &&
        (t.status === 'Assigned' || t.status === 'Loading' || t.status === 'In progress'),
    );
    if (conflictingTrip) {
      blockingErrors.push(
        `Vehicle ${vehicle.registrationNumber} is already running active trip ${conflictingTrip.id}.`,
      );
    }

    const totalCargoTons = associatedShipments.reduce(
      (sum, shp) => sum + cargoWeightInTons(shp.cargo.weightValue, shp.cargo.weightUnit),
      0,
    );
    const vehicleMaxTons = vehicleCapacityInTons(vehicle);
    if (totalCargoTons > vehicleMaxTons) {
      blockingErrors.push(
        `Cargo weight (${totalCargoTons.toFixed(1)} tons) exceeds ${vehicle.registrationNumber} capacity (${vehicleMaxTons.toFixed(1)} tons).`,
      );
    }
  }

  if (driver) {
    if (
      driver.archived ||
      driver.availability === 'On leave' ||
      driver.availability === 'Unavailable' ||
      driver.availability === 'Inactive'
    ) {
      blockingErrors.push(
        `Driver ${driver.fullName} is marked "${driver.availability}" and cannot take this trip.`,
      );
    }

    const expiredDriverDocs = driverDocuments.filter(
      (doc) => doc.driverId === driver.id && calculateDocumentStatus(doc.expiryDate) === 'Expired',
    );
    if (expiredDriverDocs.length > 0) {
      blockingErrors.push(
        `Driver ${driver.fullName} has expired document metadata (${expiredDriverDocs[0].documentType}).`,
      );
    }

    if (vehicle && !isLicenseCompatible(driver.licenseCategory, vehicle.requiredLicenseCategory)) {
      blockingErrors.push(
        `License class mismatch: ${driver.fullName} (${driver.licenseCategory}) vs ${vehicle.registrationNumber} (requires ${vehicle.requiredLicenseCategory}).`,
      );
    }

    const driverConflict = existingTrips.find(
      (t) =>
        t.id !== tripIdBeingEdited &&
        t.assignedDriverId === driver.id &&
        (t.status === 'Assigned' || t.status === 'Loading' || t.status === 'In progress'),
    );
    if (driverConflict) {
      blockingErrors.push(
        `Driver ${driver.fullName} is already assigned to active trip ${driverConflict.id}.`,
      );
    }
  }

  if (vehicle && !driver) {
    warnings.push(
      'Vehicle selected without a driver; trip will remain Pending/Planned driver assignment.',
    );
  }

  return {
    valid: blockingErrors.length === 0,
    blockingErrors,
    warnings,
  };
}

export function reorderTripStopsList(
  stops: ReadonlyArray<TripStop>,
  fromIndex: number,
  direction: 'up' | 'down',
): TripStop[] {
  const targetIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
  if (
    fromIndex < 0 ||
    fromIndex >= stops.length ||
    targetIndex < 0 ||
    targetIndex >= stops.length
  ) {
    return [...stops];
  }
  const copy = stops.map((s) => ({ ...s }));
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(targetIndex, 0, moved);
  return copy.map((stop, idx) => ({ ...stop, sequence: idx + 1 }));
}
