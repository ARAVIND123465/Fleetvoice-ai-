import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { tripFormSchema, type TripFormValues } from '@/schemas/trip.schema';
import { validateTripDispatch } from '@/services/mockTrip.service';
import type { Driver, DriverDocument } from '@/types/driver.types';
import type { Vehicle, VehicleDocument } from '@/types/fleet.types';
import type { Shipment } from '@/types/shipment.types';
import type { Trip } from '@/types/trip.types';

interface TripFormProps {
  mode: 'create' | 'edit';
  initialTrip?: Trip;
  vehicles: ReadonlyArray<Vehicle>;
  drivers: ReadonlyArray<Driver>;
  shipments: ReadonlyArray<Shipment>;
  existingTrips: ReadonlyArray<Trip>;
  vehicleDocuments: ReadonlyArray<VehicleDocument>;
  driverDocuments: ReadonlyArray<DriverDocument>;
  onSubmitTrip: (values: TripFormValues) => { ok: boolean; error?: string; trip?: Trip };
}

export function TripForm({
  mode,
  initialTrip,
  vehicles,
  drivers,
  shipments,
  existingTrips,
  vehicleDocuments,
  driverDocuments,
  onSubmitTrip,
}: TripFormProps): JSX.Element {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<TripFormValues>({
    resolver: zodResolver(tripFormSchema),
    defaultValues: initialTrip
      ? {
          tripName: initialTrip.tripName,
          origin: initialTrip.origin,
          destination: initialTrip.destination,
          region: initialTrip.region,
          departureTime: initialTrip.departureTime,
          expectedArrival: initialTrip.expectedArrival,
          estimatedDistanceKm: initialTrip.estimatedDistanceKm,
          assignedVehicleId: initialTrip.assignedVehicleId ?? '',
          assignedDriverId: initialTrip.assignedDriverId ?? '',
          shipmentIds: initialTrip.shipmentIds,
          notes: initialTrip.notes ?? '',
        }
      : {
          tripName: '',
          origin: 'Bengaluru Peenya Depot',
          destination: 'Chennai Port Gate 3',
          region: 'Tamil Nadu',
          departureTime: '2026-12-17 08:00 IST',
          expectedArrival: '2026-12-17 16:30 IST',
          estimatedDistanceKm: 350,
          assignedVehicleId: '',
          assignedDriverId: '',
          shipmentIds: [],
          notes: '',
        },
  });

  const watchedVehicleId = watch('assignedVehicleId');
  const watchedDriverId = watch('assignedDriverId');
  const rawShipmentIds = watch('shipmentIds');
  const watchedShipments = useMemo(() => rawShipmentIds ?? [], [rawShipmentIds]);

  const validation = useMemo(() => {
    const vehicle = watchedVehicleId
      ? (vehicles.find((v) => v.id === watchedVehicleId) ?? null)
      : null;
    const driver = watchedDriverId ? (drivers.find((d) => d.id === watchedDriverId) ?? null) : null;
    const associated = shipments.filter((s) => watchedShipments.includes(s.id));
    return validateTripDispatch({
      tripIdBeingEdited: initialTrip?.id,
      vehicle,
      driver,
      associatedShipments: associated,
      existingTrips,
      vehicleDocuments,
      driverDocuments,
    });
  }, [
    watchedVehicleId,
    watchedDriverId,
    watchedShipments,
    initialTrip?.id,
    vehicles,
    drivers,
    shipments,
    existingTrips,
    vehicleDocuments,
    driverDocuments,
  ]);

  const toggleShipment = (id: string): void => {
    const next = watchedShipments.includes(id)
      ? watchedShipments.filter((s) => s !== id)
      : [...watchedShipments, id];
    setValue('shipmentIds', next);
  };

  const onValidSubmit = (values: TripFormValues): void => {
    setSubmitError(null);
    if (!validation.valid) {
      setSubmitError(validation.blockingErrors.join(' '));
      return;
    }
    const res = onSubmitTrip(values);
    if (!res.ok) {
      setSubmitError(res.error ?? 'Unable to save simulated trip.');
      return;
    }
    navigate(`/app/trips/${res.trip?.id ?? initialTrip?.id ?? ''}`);
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy';

  return (
    <form onSubmit={handleSubmit(onValidSubmit)} noValidate className="space-y-6 text-xs">
      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Illustrative Corridor &amp; Trip Parameters
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="font-semibold text-navy sm:col-span-2">
            Trip Name *
            <input
              {...register('tripName')}
              placeholder="NH-44 Bengaluru to Salem Multi-Drop"
              className={inputClass}
            />
            {errors.tripName ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.tripName.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Operational Region *
            <select {...register('region')} className={inputClass}>
              {OPERATIONAL_REGIONS.filter((r) => r !== 'All Regions').map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            Origin *
            <input {...register('origin')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Destination *
            <input {...register('destination')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Estimated Distance (km · Illustrative) *
            <input type="number" {...register('estimatedDistanceKm')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Planned Departure *
            <input {...register('departureTime')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Expected Arrival *
            <input {...register('expectedArrival')} className={inputClass} />
          </label>
        </div>
      </div>

      <div className="fv-card p-5">
        <h2 className="font-display text-lg font-semibold text-navy">
          Vehicle, Driver &amp; Shipment Manifest
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="font-semibold text-navy">
            Assigned Vehicle
            <select {...register('assignedVehicleId')} className={inputClass}>
              <option value="">Assign later</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} · {v.loadCapacity} {v.capacityUnit} ({v.status})
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            Assigned Driver
            <select {...register('assignedDriverId')} className={inputClass}>
              <option value="">Assign later</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} · {d.licenseCategory} ({d.availability})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4">
          <span className="font-semibold text-navy">Associate Shipments to Trip Manifest:</span>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shipments.map((s) => {
              const checked = watchedShipments.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleShipment(s.id)}
                  aria-pressed={checked}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left ${
                    checked
                      ? 'border-navy bg-navy text-frost'
                      : 'border-navy/15 bg-frost text-navy hover:bg-powder-soft'
                  }`}
                >
                  <span>
                    <strong className="font-mono">{s.id}</strong> · {s.destination}
                  </span>
                  <span className="font-mono text-[11px]">
                    {s.cargo.weightValue} {s.cargo.weightUnit}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {validation.blockingErrors.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/30 bg-coral-soft/65 p-3.5 text-coral-ink"
        >
          <div className="mb-1 flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Blocking Trip Dispatch Validation</span>
          </div>
          <ul className="space-y-1">
            {validation.blockingErrors.map((err, i) => (
              <li key={i}>• {err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {submitError ? (
        <div className="rounded-xl border border-coral-deep/30 bg-coral-soft p-3 font-semibold text-coral-ink">
          {submitError}
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => navigate('/app/trips')}
          className="rounded-xl border border-navy/15 bg-surface px-4 py-2 text-xs font-semibold text-navy"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!validation.valid}
          className="btn-primary gap-1.5 text-xs disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {mode === 'create' ? 'Create Simulated Trip' : 'Save Trip Changes'}
        </button>
      </div>
    </form>
  );
}
