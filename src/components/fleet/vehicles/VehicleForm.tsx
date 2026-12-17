import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  FLEET_VEHICLE_TYPES,
  FUEL_TYPES,
  LICENSE_CATEGORIES,
  OPERATIONAL_REGIONS,
  OWNERSHIP_TYPES,
} from '@/data/fleet.mock';
import { vehicleFormSchema, type VehicleFormValues } from '@/schemas/vehicle.schema';
import type { Vehicle } from '@/types/fleet.types';

interface VehicleFormProps {
  mode: 'create' | 'edit';
  initialVehicle?: Vehicle;
  existingRegistrations: ReadonlyArray<{ id: string; registrationNumber: string }>;
  onSubmitValues: (values: VehicleFormValues) => void;
}

export function VehicleForm({
  mode,
  initialVehicle,
  existingRegistrations,
  onSubmitValues,
}: VehicleFormProps): JSX.Element {
  const navigate = useNavigate();
  const [discardWarnOpen, setDiscardWarnOpen] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: initialVehicle
      ? {
          registrationNumber: initialVehicle.registrationNumber,
          displayName: initialVehicle.displayName,
          manufacturer: initialVehicle.manufacturer,
          model: initialVehicle.model,
          manufacturingYear: initialVehicle.manufacturingYear,
          vehicleType: initialVehicle.vehicleType,
          fuelType: initialVehicle.fuelType,
          loadCapacity: initialVehicle.loadCapacity,
          capacityUnit: initialVehicle.capacityUnit,
          odometerKm: initialVehicle.odometerKm,
          ownershipType: initialVehicle.ownershipType,
          region: initialVehicle.region,
          homeDepot: initialVehicle.homeDepot,
          requiredLicenseCategory: initialVehicle.requiredLicenseCategory,
          registrationExpiry: initialVehicle.registrationExpiry,
          insuranceExpiry: initialVehicle.insuranceExpiry,
          fitnessExpiry: initialVehicle.fitnessExpiry,
          permitExpiry: initialVehicle.permitExpiry,
          pollutionExpiry: initialVehicle.pollutionExpiry,
          notes: initialVehicle.notes ?? '',
        }
      : {
          registrationNumber: '',
          displayName: '',
          manufacturer: '',
          model: '',
          manufacturingYear: 2024,
          vehicleType: 'Heavy truck',
          fuelType: 'Diesel',
          loadCapacity: 16,
          capacityUnit: 'Tons',
          odometerKm: 12000,
          ownershipType: 'Company-owned',
          region: 'Tamil Nadu',
          homeDepot: 'Bengaluru Peenya Depot',
          requiredLicenseCategory: 'HMV',
          registrationExpiry: '2028-12-31',
          insuranceExpiry: '2027-12-31',
          fitnessExpiry: '2027-12-31',
          permitExpiry: '2027-12-31',
          pollutionExpiry: '2027-06-30',
          notes: '',
        },
  });

  const handleFormSubmit = (values: VehicleFormValues): void => {
    const cleanReg = values.registrationNumber.trim().toUpperCase();
    const duplicate = existingRegistrations.some(
      (v) => v.registrationNumber.toUpperCase() === cleanReg && v.id !== initialVehicle?.id,
    );
    if (duplicate) {
      setError('registrationNumber', {
        type: 'manual',
        message: `Vehicle registration ${cleanReg} already exists in this workspace.`,
      });
      return;
    }
    onSubmitValues(values);
  };

  const handleCancel = (): void => {
    if (isDirty) {
      setDiscardWarnOpen(true);
      return;
    }
    navigate(initialVehicle ? `/app/fleet/${initialVehicle.id}` : '/app/fleet');
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral';

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-6">
      {isDirty ? (
        <div
          role="status"
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-navy/15 bg-powder-soft/50 px-4 py-2.5 text-xs font-semibold text-navy"
        >
          <AlertCircle className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <span>Unsaved simulated changes — save before leaving this page.</span>
        </div>
      ) : null}

      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Vehicle Identity &amp; Class
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-navy">
            Registration Number *
            <input
              {...register('registrationNumber')}
              placeholder="KA-01-FB-2099"
              className={inputClass}
            />
            {errors.registrationNumber ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.registrationNumber.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Vehicle Display Name *
            <input
              {...register('displayName')}
              placeholder="BharatBenz 2823R · Corridor Unit"
              className={inputClass}
            />
            {errors.displayName ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.displayName.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Vehicle Category *
            <select {...register('vehicleType')} className={inputClass}>
              {FLEET_VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Manufacturer *
            <input {...register('manufacturer')} placeholder="BharatBenz" className={inputClass} />
            {errors.manufacturer ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.manufacturer.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Model *
            <input {...register('model')} placeholder="2823R" className={inputClass} />
            {errors.model ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.model.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Manufacturing Year *
            <input type="number" {...register('manufacturingYear')} className={inputClass} />
            {errors.manufacturingYear ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.manufacturingYear.message}
              </span>
            ) : null}
          </label>
        </div>
      </div>

      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Capacity, Ownership &amp; Depot Operations
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-navy">
            Fuel Type *
            <select {...register('fuelType')} className={inputClass}>
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Load Capacity *
            <input type="number" step="0.5" {...register('loadCapacity')} className={inputClass} />
            {errors.loadCapacity ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.loadCapacity.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Capacity Unit *
            <select {...register('capacityUnit')} className={inputClass}>
              <option value="Tons">Tons</option>
              <option value="Kg">Kg</option>
              <option value="CBM">CBM</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Current Odometer (km) *
            <input type="number" {...register('odometerKm')} className={inputClass} />
            {errors.odometerKm ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.odometerKm.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Ownership Type *
            <select {...register('ownershipType')} className={inputClass}>
              {OWNERSHIP_TYPES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-navy">
            Required License Class *
            <select {...register('requiredLicenseCategory')} className={inputClass}>
              {LICENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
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

          <label className="block text-xs font-semibold text-navy sm:col-span-2">
            Home Depot *
            <input
              {...register('homeDepot')}
              placeholder="Bengaluru Peenya Depot"
              className={inputClass}
            />
            {errors.homeDepot ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.homeDepot.message}
              </span>
            ) : null}
          </label>
        </div>
      </div>

      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Document Expiry Metadata (Simulated Dates)
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-navy">
            Registration Expiry *
            <input type="date" {...register('registrationExpiry')} className={inputClass} />
            {errors.registrationExpiry ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.registrationExpiry.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Insurance Expiry *
            <input type="date" {...register('insuranceExpiry')} className={inputClass} />
            {errors.insuranceExpiry ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.insuranceExpiry.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Fitness Certificate Expiry *
            <input type="date" {...register('fitnessExpiry')} className={inputClass} />
            {errors.fitnessExpiry ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.fitnessExpiry.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Permit Expiry *
            <input type="date" {...register('permitExpiry')} className={inputClass} />
            {errors.permitExpiry ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.permitExpiry.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy">
            Pollution Certificate Expiry *
            <input type="date" {...register('pollutionExpiry')} className={inputClass} />
            {errors.pollutionExpiry ? (
              <span className="mt-1 block text-[11px] font-medium text-coral-deep">
                {errors.pollutionExpiry.message}
              </span>
            ) : null}
          </label>

          <label className="block text-xs font-semibold text-navy sm:col-span-2 lg:col-span-3">
            Optional Notes
            <textarea
              {...register('notes')}
              rows={2}
              placeholder="Standby bay details or vehicle notes..."
              className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/70 p-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            />
          </label>
        </div>
      </div>

      {discardWarnOpen ? (
        <div
          role="alertdialog"
          aria-label="Discard unsaved vehicle changes"
          className="rounded-2xl border border-coral-deep/30 bg-coral-soft/60 p-4 text-xs text-coral-ink"
        >
          <p className="font-semibold">
            You have unsaved edits in this simulated vehicle form. Leave without saving?
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() =>
                navigate(initialVehicle ? `/app/fleet/${initialVehicle.id}` : '/app/fleet')
              }
              className="rounded-xl bg-coral px-3 py-1.5 font-bold text-navy"
            >
              Discard Changes
            </button>
            <button
              type="button"
              onClick={() => setDiscardWarnOpen(false)}
              className="rounded-xl border border-navy/20 bg-surface px-3 py-1.5 font-semibold text-navy"
            >
              Keep Editing
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-xl border border-navy/15 bg-surface px-4 py-2.5 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary gap-1.5 text-xs">
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {mode === 'create' ? 'Save Simulated Vehicle' : 'Save Vehicle Changes'}
        </button>
      </div>
    </form>
  );
}
