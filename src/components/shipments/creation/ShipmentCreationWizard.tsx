import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { SHIPMENT_CATEGORIES } from '@/data/shipments.mock';
import { shipmentFormSchema, type ShipmentFormValues } from '@/schemas/shipment.schema';
import { REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import { checkCargoCapacityCompatibility } from '@/services/mockShipment.service';
import type { Customer, Warehouse } from '@/types/customer.types';
import type { Driver } from '@/types/driver.types';
import type { Vehicle } from '@/types/fleet.types';
import type { Shipment } from '@/types/shipment.types';

const WIZARD_STEPS = [
  { id: 1, label: 'Customer Info' },
  { id: 2, label: 'Shipment & Cargo' },
  { id: 3, label: 'Locations' },
  { id: 4, label: 'Vehicle & Driver' },
  { id: 5, label: 'Schedule' },
  { id: 6, label: 'Review & Confirm' },
] as const;

interface ShipmentCreationWizardProps {
  mode: 'create' | 'edit';
  initialShipment?: Shipment;
  customers: ReadonlyArray<Customer>;
  warehouses: ReadonlyArray<Warehouse>;
  vehicles: ReadonlyArray<Vehicle>;
  drivers: ReadonlyArray<Driver>;
  existingShipmentIds: ReadonlyArray<string>;
  onSubmitShipment: (
    values: ShipmentFormValues,
    asDraft: boolean,
  ) => { ok: boolean; error?: string; shipment?: Shipment };
}

export function ShipmentCreationWizard({
  mode,
  initialShipment,
  customers,
  warehouses,
  vehicles,
  drivers,
  existingShipmentIds,
  onSubmitShipment,
}: ShipmentCreationWizardProps): JSX.Element {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    trigger,
    formState: { errors, isDirty },
  } = useForm<ShipmentFormValues>({
    resolver: zodResolver(shipmentFormSchema),
    defaultValues: initialShipment
      ? {
          referenceNumber: initialShipment.referenceNumber,
          customerId: initialShipment.customerId,
          category: initialShipment.category,
          cargoDescription: initialShipment.cargo.description,
          packageCount: initialShipment.cargo.packageCount,
          weightValue: initialShipment.cargo.weightValue,
          weightUnit: initialShipment.cargo.weightUnit,
          volumeCbm: initialShipment.cargo.volumeCbm,
          specialHandling: initialShipment.cargo.specialHandling ?? '',
          temperatureRequirement: initialShipment.cargo.temperatureRequirement ?? '',
          pickupWarehouseId: initialShipment.pickupWarehouseId,
          destination: initialShipment.destination,
          region: initialShipment.region,
          pickupDate: initialShipment.pickupDate,
          pickupTime: initialShipment.pickupTime,
          expectedDeliveryDate: initialShipment.expectedDeliveryDate,
          expectedDeliveryTime: initialShipment.expectedDeliveryTime,
          priority: initialShipment.priority,
          assignedVehicleId: initialShipment.assignedVehicleId ?? '',
          assignedDriverId: initialShipment.assignedDriverId ?? '',
          notes: initialShipment.notes ?? '',
        }
      : {
          referenceNumber: `SHP-${Math.floor(4910 + Math.random() * 80)}`,
          customerId: customers[0]?.id ?? '',
          category: 'Retail distribution',
          cargoDescription: '',
          packageCount: 20,
          weightValue: 4.5,
          weightUnit: 'tons',
          volumeCbm: 18,
          specialHandling: '',
          temperatureRequirement: '',
          pickupWarehouseId: warehouses[0]?.id ?? '',
          destination: 'Coimbatore Hub',
          region: 'Tamil Nadu',
          pickupDate: REFERENCE_TODAY_ISO,
          pickupTime: '14:00 IST',
          expectedDeliveryDate: REFERENCE_TODAY_ISO,
          expectedDeliveryTime: '19:30 IST',
          priority: 'Standard',
          assignedVehicleId: '',
          assignedDriverId: '',
          notes: '',
        },
  });

  const values = watch();
  const selectedVehicle = vehicles.find((v) => v.id === values.assignedVehicleId);
  const selectedCustomer = customers.find((c) => c.id === values.customerId);
  const selectedWarehouse = warehouses.find((w) => w.id === values.pickupWarehouseId);
  const selectedDriver = drivers.find((d) => d.id === values.assignedDriverId);

  const capacityCheck = selectedVehicle
    ? checkCargoCapacityCompatibility(
        selectedVehicle,
        Number(values.weightValue || 0),
        values.weightUnit,
      )
    : null;

  const stepFields: Readonly<Record<number, ReadonlyArray<keyof ShipmentFormValues>>> = {
    1: ['referenceNumber', 'customerId', 'category'],
    2: ['cargoDescription', 'packageCount', 'weightValue', 'weightUnit', 'volumeCbm'],
    3: ['pickupWarehouseId', 'destination', 'region'],
    4: ['assignedVehicleId', 'assignedDriverId'],
    5: ['pickupDate', 'pickupTime', 'expectedDeliveryDate', 'expectedDeliveryTime', 'priority'],
    6: [],
  };

  const handleNext = async (): Promise<void> => {
    const valid = await trigger([...stepFields[step]]);
    if (!valid) return;
    if (step === 4 && capacityCheck && !capacityCheck.compatible) {
      setSubmitError(
        `Cargo weight (${capacityCheck.cargoTons.toFixed(1)} tons) exceeds ${selectedVehicle?.registrationNumber} capacity (${capacityCheck.capacityTons.toFixed(1)} tons).`,
      );
      return;
    }
    setSubmitError(null);
    setStep((s) => Math.min(6, s + 1));
  };

  const submitWithMode = (asDraft: boolean) =>
    handleSubmit((formValues) => {
      setSubmitError(null);
      if (
        mode === 'create' &&
        existingShipmentIds.includes(formValues.referenceNumber.trim().toUpperCase())
      ) {
        setSubmitError(
          `Duplicate shipment reference ${formValues.referenceNumber.toUpperCase()} exists in workspace.`,
        );
        return;
      }
      const res = onSubmitShipment(formValues, asDraft);
      if (!res.ok) {
        setSubmitError(res.error ?? 'Unable to save shipment.');
        return;
      }
      navigate(`/app/shipments/${res.shipment?.id ?? initialShipment?.id ?? ''}`);
    });

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral';

  return (
    <form onSubmit={submitWithMode(false)} noValidate className="space-y-6">
      <nav aria-label="Shipment wizard progress" className="fv-card p-3">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {WIZARD_STEPS.map((st) => (
            <li key={st.id}>
              <button
                type="button"
                onClick={() => setStep(st.id)}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  step === st.id
                    ? 'bg-navy text-frost'
                    : step > st.id
                      ? 'bg-success-soft text-success'
                      : 'bg-frost text-navy-muted'
                }`}
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface/20 font-mono text-[11px]">
                  {st.id}
                </span>
                <span className="truncate">{st.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {isDirty ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-navy/15 bg-powder-soft/45 px-4 py-2 text-xs font-semibold text-navy"
        >
          <AlertCircle className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <span>Unsaved shipment draft modifications present.</span>
        </div>
      ) : null}

      <div className="fv-card p-5">
        {step === 1 ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-navy">
              Step 1 · Customer &amp; Shipment Identity
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-navy">
                Shipment Reference ID *
                <input
                  {...register('referenceNumber')}
                  disabled={mode === 'edit'}
                  className={inputClass}
                />
                {errors.referenceNumber ? (
                  <span className="mt-1 block text-[11px] text-coral-deep">
                    {errors.referenceNumber.message}
                  </span>
                ) : null}
              </label>

              <label className="block text-xs font-semibold text-navy">
                Customer *
                <select {...register('customerId')} className={inputClass}>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName} ({c.preferredLanguage})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-navy">
                Shipment Category *
                <select {...register('category')} className={inputClass}>
                  {SHIPMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-navy">
              Step 2 · Cargo Quantities &amp; Handling
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-xs font-semibold text-navy sm:col-span-2 lg:col-span-3">
                Cargo Description *
                <input
                  {...register('cargoDescription')}
                  placeholder="Consumer appliances, chilled vials, automotive castings..."
                  className={inputClass}
                />
                {errors.cargoDescription ? (
                  <span className="mt-1 block text-[11px] text-coral-deep">
                    {errors.cargoDescription.message}
                  </span>
                ) : null}
              </label>

              <label className="block text-xs font-semibold text-navy">
                Package Count *
                <input type="number" {...register('packageCount')} className={inputClass} />
                {errors.packageCount ? (
                  <span className="mt-1 block text-[11px] text-coral-deep">
                    {errors.packageCount.message}
                  </span>
                ) : null}
              </label>

              <label className="block text-xs font-semibold text-navy">
                Total Cargo Weight *
                <input
                  type="number"
                  step="0.5"
                  {...register('weightValue')}
                  className={inputClass}
                />
                {errors.weightValue ? (
                  <span className="mt-1 block text-[11px] text-coral-deep">
                    {errors.weightValue.message}
                  </span>
                ) : null}
              </label>

              <label className="block text-xs font-semibold text-navy">
                Weight Unit *
                <select {...register('weightUnit')} className={inputClass}>
                  <option value="tons">Tons</option>
                  <option value="kg">Kg</option>
                </select>
              </label>

              <label className="block text-xs font-semibold text-navy">
                Cargo Volume (CBM) *
                <input type="number" step="0.5" {...register('volumeCbm')} className={inputClass} />
              </label>

              <label className="block text-xs font-semibold text-navy">
                Special Handling
                <input
                  {...register('specialHandling')}
                  placeholder="Keep dry, fragile pallets..."
                  className={inputClass}
                />
              </label>

              <label className="block text-xs font-semibold text-navy">
                Temperature Requirement
                <input
                  {...register('temperatureRequirement')}
                  placeholder="2C to 8C (if reefer)"
                  className={inputClass}
                />
              </label>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-navy">
              Step 3 · Pickup Warehouse &amp; Delivery Location
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-navy">
                Pickup Warehouse / Depot *
                <select {...register('pickupWarehouseId')} className={inputClass}>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.city})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-navy">
                Delivery Location *
                <input
                  {...register('destination')}
                  placeholder="Chennai Port Gate 3"
                  className={inputClass}
                />
                {errors.destination ? (
                  <span className="mt-1 block text-[11px] text-coral-deep">
                    {errors.destination.message}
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
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-navy">
              Step 4 · Vehicle &amp; Driver Assignment (Capacity Verified)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-navy">
                Assigned Vehicle (optional)
                <select {...register('assignedVehicleId')} className={inputClass}>
                  <option value="">Assign later</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber} · {v.loadCapacity} {v.capacityUnit} ({v.status})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-navy">
                Assigned Driver (optional)
                <select {...register('assignedDriverId')} className={inputClass}>
                  <option value="">Assign later</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} · {d.preferredLanguage} ({d.availability})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {capacityCheck ? (
              <div
                className={`rounded-2xl border p-3 text-xs font-semibold ${
                  capacityCheck.compatible
                    ? 'border-success/25 bg-success-soft text-success'
                    : 'border-coral-deep/30 bg-coral-soft text-coral-ink'
                }`}
              >
                {capacityCheck.compatible
                  ? `Cargo (${capacityCheck.cargoTons.toFixed(1)} tons) fits within ${selectedVehicle?.registrationNumber} capacity (${capacityCheck.capacityTons.toFixed(1)} tons).`
                  : `Capacity violation: ${capacityCheck.cargoTons.toFixed(1)} tons exceeds ${selectedVehicle?.registrationNumber} limit (${capacityCheck.capacityTons.toFixed(1)} tons).`}
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 5 ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-navy">
              Step 5 · Schedule &amp; Delivery Priority
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-xs font-semibold text-navy">
                Pickup Date *
                <input type="date" {...register('pickupDate')} className={inputClass} />
              </label>
              <label className="block text-xs font-semibold text-navy">
                Pickup Time *
                <input {...register('pickupTime')} className={inputClass} />
              </label>
              <label className="block text-xs font-semibold text-navy">
                Priority *
                <select {...register('priority')} className={inputClass}>
                  <option value="Standard">Standard</option>
                  <option value="Priority">Priority</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-navy">
                Expected Delivery Date *
                <input type="date" {...register('expectedDeliveryDate')} className={inputClass} />
                {errors.expectedDeliveryDate ? (
                  <span className="mt-1 block text-[11px] text-coral-deep">
                    {errors.expectedDeliveryDate.message}
                  </span>
                ) : null}
              </label>
              <label className="block text-xs font-semibold text-navy">
                Expected Delivery Time *
                <input {...register('expectedDeliveryTime')} className={inputClass} />
              </label>
              <label className="block text-xs font-semibold text-navy sm:col-span-2 lg:col-span-3">
                Operational Notes
                <textarea
                  {...register('notes')}
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/70 p-3 text-sm text-navy"
                />
              </label>
            </div>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="space-y-4 text-xs">
            <h2 className="font-display text-lg font-semibold text-navy">
              Step 6 · Review &amp; Confirm Simulated Shipment
            </h2>
            <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-navy/10 bg-frost/75 p-4 sm:grid-cols-3">
              <div>
                <dt className="text-navy-muted">Reference &amp; Customer</dt>
                <dd className="font-semibold text-navy">
                  {values.referenceNumber} · {selectedCustomer?.companyName}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Cargo</dt>
                <dd className="font-semibold text-navy">
                  {values.cargoDescription || '—'} ({values.packageCount} pkgs ·{' '}
                  {values.weightValue} {values.weightUnit})
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Corridor</dt>
                <dd className="font-semibold text-navy">
                  {selectedWarehouse?.name} → {values.destination}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Assigned Vehicle &amp; Driver</dt>
                <dd className="font-semibold text-navy">
                  {selectedVehicle?.registrationNumber ?? 'Unassigned'} ·{' '}
                  {selectedDriver?.fullName ?? 'Unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Planned Window</dt>
                <dd className="font-mono font-semibold text-navy">
                  {values.pickupDate} {values.pickupTime} → {values.expectedDeliveryDate}{' '}
                  {values.expectedDeliveryTime}
                </dd>
              </div>
              <div>
                <dt className="text-navy-muted">Priority</dt>
                <dd className="font-semibold text-navy">{values.priority}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>

      {submitError ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/30 bg-coral-soft p-3 text-xs font-semibold text-coral-ink"
        >
          {submitError}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate('/app/shipments')}
            className="rounded-xl border border-navy/15 bg-surface px-4 py-2 text-xs font-semibold text-navy"
          >
            Cancel
          </button>
          {mode === 'create' ? (
            <button
              type="button"
              onClick={submitWithMode(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save Draft
            </button>
          ) : null}
        </div>

        <div className="flex gap-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-surface px-4 py-2 text-xs font-semibold text-navy"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>
          ) : null}
          {step < 6 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary inline-flex items-center gap-1 text-xs"
            >
              <span>Continue</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {mode === 'create' ? 'Confirm Simulated Shipment' : 'Save Shipment Updates'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
