import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { assignmentFormSchema, type AssignmentFormValues } from '@/schemas/assignment.schema';
import { validateVehicleAssignment } from '@/services/mockAssignment.service';
import { REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import type { VehicleAssignment } from '@/types/assignment.types';
import type { Driver, DriverDocument } from '@/types/driver.types';
import type { Vehicle, VehicleDocument } from '@/types/fleet.types';
import { AssignmentConflictDialog } from './AssignmentConflictDialog';

interface AssignmentFormProps {
  vehicles: ReadonlyArray<Vehicle>;
  drivers: ReadonlyArray<Driver>;
  assignments: ReadonlyArray<VehicleAssignment>;
  vehicleDocuments: ReadonlyArray<VehicleDocument>;
  driverDocuments: ReadonlyArray<DriverDocument>;
  defaultVehicleId?: string;
  defaultDriverId?: string;
  onAssign: (
    values: AssignmentFormValues,
    confirmReplaceConflict: boolean,
  ) => { ok: boolean; error?: string };
}

export function AssignmentForm({
  vehicles,
  drivers,
  assignments,
  vehicleDocuments,
  driverDocuments,
  defaultVehicleId,
  defaultDriverId,
  onAssign,
}: AssignmentFormProps): JSX.Element {
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<AssignmentFormValues | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );

  const initialVehicle =
    vehicles.find((v) => v.id === defaultVehicleId) ??
    vehicles.find((v) => v.status === 'Available') ??
    vehicles[0];
  const initialDriver =
    drivers.find((d) => d.id === defaultDriverId) ??
    drivers.find((d) => d.availability === 'Available') ??
    drivers[0];

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      vehicleId: initialVehicle?.id ?? '',
      driverId: initialDriver?.id ?? '',
      startDate: REFERENCE_TODAY_ISO,
      expectedEndDate: '2026-12-20',
      region: initialVehicle?.region ?? 'Tamil Nadu',
      notes: '',
    },
  });

  const selectedVehicleId = watch('vehicleId');
  const selectedDriverId = watch('driverId');

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const selectedDriver = drivers.find((d) => d.id === selectedDriverId);

  const validation = useMemo(() => {
    if (!selectedVehicle || !selectedDriver) return null;
    return validateVehicleAssignment({
      vehicle: selectedVehicle,
      driver: selectedDriver,
      assignments,
      vehicleDocuments,
      driverDocuments,
    });
  }, [selectedVehicle, selectedDriver, assignments, vehicleDocuments, driverDocuments]);

  const submitForm = (values: AssignmentFormValues): void => {
    setFeedback(null);
    if (!validation || validation.hasBlockingIssues) {
      setFeedback({
        kind: 'error',
        text:
          validation?.issues.map((i) => i.message).join(' ') ?? 'Select valid vehicle and driver.',
      });
      return;
    }
    if (validation.requiresReplaceConfirmation) {
      setPendingValues(values);
      setConfirmDialogOpen(true);
      return;
    }
    const res = onAssign(values, false);
    setFeedback(
      res.ok
        ? { kind: 'success', text: 'Simulated vehicle-driver assignment confirmed.' }
        : { kind: 'error', text: res.error ?? 'Unable to assign.' },
    );
  };

  const handleConfirmReplace = (): void => {
    if (!pendingValues) return;
    const res = onAssign(pendingValues, true);
    setConfirmDialogOpen(false);
    setPendingValues(null);
    setFeedback(
      res.ok
        ? {
            kind: 'success',
            text: 'Replaced prior assignment and updated workspace registry cleanly.',
          }
        : { kind: 'error', text: res.error ?? 'Replacement failed.' },
    );
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral';

  return (
    <>
      <form onSubmit={handleSubmit(submitForm)} noValidate className="fv-card space-y-4 p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-navy">
            Create Simulated Vehicle-Driver Assignment
          </h2>
          <p className="mt-1 text-xs text-navy-muted">
            Checks availability, maintenance holds, document expiry metadata, license compatibility,
            and active assignment conflicts before pairing. Does not initiate live dispatching.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block text-xs font-semibold text-navy">
            Vehicle *
            <select
              {...register('vehicleId')}
              aria-label="Select vehicle for assignment"
              className={inputClass}
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} · {v.vehicleType} ({v.status}, req{' '}
                  {v.requiredLicenseCategory})
                </option>
              ))}
            </select>
            {errors.vehicleId ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.vehicleId.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Driver *
            <select
              {...register('driverId')}
              aria-label="Select driver for assignment"
              className={inputClass}
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} · {d.licenseCategory} ({d.availability})
                </option>
              ))}
            </select>
            {errors.driverId ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.driverId.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Start Date *
            <input type="date" {...register('startDate')} className={inputClass} />
          </label>

          <label className="block text-xs font-semibold text-navy">
            Expected End Date *
            <input type="date" {...register('expectedEndDate')} className={inputClass} />
            {errors.expectedEndDate ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.expectedEndDate.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Operational Region *
            <select {...register('region')} className={inputClass}>
              {OPERATIONAL_REGIONS.filter((r) => r !== 'All Regions').map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Assignment Notes
            <input
              {...register('notes')}
              placeholder="Standby swap or corridor rotation note..."
              className={inputClass}
            />
          </label>
        </div>

        {validation && validation.issues.length > 0 ? (
          <div
            role="status"
            className={`rounded-2xl border p-3.5 text-xs ${
              validation.hasBlockingIssues
                ? 'border-coral-deep/35 bg-coral-soft/60 text-coral-ink'
                : 'border-navy/15 bg-powder-soft/60 text-navy'
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>
                {validation.hasBlockingIssues
                  ? 'Blocking Assignment Validation Errors'
                  : 'Reassignment Confirmation Required'}
              </span>
            </div>
            <ul className="space-y-1">
              {validation.issues.map((i, idx) => (
                <li key={`${i.code}-${idx}`}>• {i.message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {feedback ? (
          <div
            role="alert"
            className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
              feedback.kind === 'success'
                ? 'border-success/25 bg-success-soft text-success'
                : 'border-coral-deep/25 bg-coral-soft text-coral-ink'
            }`}
          >
            {feedback.kind === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={Boolean(validation?.hasBlockingIssues)}
            className="btn-primary text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            Confirm Assignment
          </button>
        </div>
      </form>

      <AssignmentConflictDialog
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        issues={validation?.issues ?? []}
        vehicleReg={selectedVehicle?.registrationNumber ?? ''}
        driverName={selectedDriver?.fullName ?? ''}
        onConfirmReplace={handleConfirmReplace}
      />
    </>
  );
}
