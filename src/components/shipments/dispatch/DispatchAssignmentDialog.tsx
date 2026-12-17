import { useMemo, useState } from 'react';
import { ShieldAlert, Truck } from 'lucide-react';
import { checkCargoCapacityCompatibility } from '@/services/mockShipment.service';
import { validateVehicleAssignment } from '@/services/mockAssignment.service';
import type { VehicleAssignment } from '@/types/assignment.types';
import type { Driver, DriverDocument } from '@/types/driver.types';
import type { Vehicle, VehicleDocument } from '@/types/fleet.types';
import type { Shipment } from '@/types/shipment.types';
import type { Trip } from '@/types/trip.types';

interface DispatchAssignmentDialogProps {
  shipment: Shipment;
  vehicles: ReadonlyArray<Vehicle>;
  drivers: ReadonlyArray<Driver>;
  trips: ReadonlyArray<Trip>;
  assignments: ReadonlyArray<VehicleAssignment>;
  vehicleDocuments: ReadonlyArray<VehicleDocument>;
  driverDocuments: ReadonlyArray<DriverDocument>;
  onAssign: (params: { vehicleId: string; driverId: string; tripId?: string | null }) => {
    ok: boolean;
    error?: string;
  };
}

export function DispatchAssignmentDialog({
  shipment,
  vehicles,
  drivers,
  trips,
  assignments,
  vehicleDocuments,
  driverDocuments,
  onAssign,
}: DispatchAssignmentDialogProps): JSX.Element {
  const [vehicleId, setVehicleId] = useState(
    shipment.assignedVehicleId ?? vehicles.find((v) => v.status === 'Available')?.id ?? '',
  );
  const [driverId, setDriverId] = useState(
    shipment.assignedDriverId ?? drivers.find((d) => d.availability === 'Available')?.id ?? '',
  );
  const [tripId, setTripId] = useState(shipment.tripId ?? '');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId);
  const selectedDriver = drivers.find((d) => d.id === driverId);

  const validationIssues = useMemo(() => {
    const errors: string[] = [];
    if (selectedVehicle && selectedDriver) {
      const cap = checkCargoCapacityCompatibility(
        selectedVehicle,
        shipment.cargo.weightValue,
        shipment.cargo.weightUnit,
      );
      if (!cap.compatible) {
        errors.push(
          `Cargo weight (${cap.cargoTons.toFixed(1)} tons) exceeds ${selectedVehicle.registrationNumber} capacity (${cap.capacityTons.toFixed(1)} tons).`,
        );
      }
      const res = validateVehicleAssignment({
        vehicle: selectedVehicle,
        driver: selectedDriver,
        assignments,
        vehicleDocuments,
        driverDocuments,
      });
      res.issues.filter((i) => i.severity === 'blocking').forEach((i) => errors.push(i.message));
    }
    return errors;
  }, [selectedVehicle, selectedDriver, shipment, assignments, vehicleDocuments, driverDocuments]);

  const handleConfirmDispatch = (): void => {
    setFeedback(null);
    if (!vehicleId || !driverId) {
      setFeedback({ kind: 'error', text: 'Select both an eligible vehicle and driver.' });
      return;
    }
    const res = onAssign({ vehicleId, driverId, tripId: tripId || null });
    setFeedback(
      res.ok
        ? { kind: 'success', text: 'Simulated dispatch assignment confirmed cleanly.' }
        : { kind: 'error', text: res.error ?? 'Dispatch assignment blocked.' },
    );
  };

  return (
    <div className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2">
        <Truck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold text-navy">
          Simulated Dispatch &amp; Trip Assignment
        </h2>
      </div>
      <p className="text-navy-muted">
        Validates Fleet vehicle capacity ({shipment.cargo.weightValue} {shipment.cargo.weightUnit}),
        driver availability, license class, and document expiry before assigning. Does not issue
        live carrier tenders.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="font-semibold text-navy">
          Vehicle
          <select
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="">Select vehicle...</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} · {v.loadCapacity} {v.capacityUnit} ({v.status})
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Driver
          <select
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="">Select driver...</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} · {d.licenseCategory} ({d.availability})
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Associate Trip (optional)
          <select
            value={tripId}
            onChange={(e) => setTripId(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="">Standalone leg</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} · {t.tripName} ({t.status})
              </option>
            ))}
          </select>
        </label>
      </div>

      {validationIssues.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/30 bg-coral-soft/60 p-3 text-coral-ink"
        >
          <div className="mb-1 flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Blocking Assignment Validation Checks</span>
          </div>
          <ul className="space-y-1">
            {validationIssues.map((msg, i) => (
              <li key={i}>• {msg}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className={`rounded-xl border p-3 font-semibold ${
            feedback.kind === 'success'
              ? 'border-success/25 bg-success-soft text-success'
              : 'border-coral-deep/30 bg-coral-soft text-coral-ink'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleConfirmDispatch}
          disabled={validationIssues.length > 0}
          className="btn-primary text-xs disabled:opacity-50"
        >
          Confirm Simulated Dispatch
        </button>
      </div>
    </div>
  );
}
