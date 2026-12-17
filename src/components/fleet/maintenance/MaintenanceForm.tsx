import { zodResolver } from '@hookform/resolvers/zod';
import { Wrench } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { MAINTENANCE_CATEGORIES, MAINTENANCE_STATUSES } from '@/data/maintenance.mock';
import { maintenanceFormSchema, type MaintenanceFormValues } from '@/schemas/assignment.schema';
import { REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import type { Vehicle } from '@/types/fleet.types';

interface MaintenanceFormProps {
  vehicles: ReadonlyArray<Vehicle>;
  defaultVehicleId?: string;
  onSubmitMaintenance: (values: MaintenanceFormValues) => void;
}

export function MaintenanceForm({
  vehicles,
  defaultVehicleId,
  onSubmitMaintenance,
}: MaintenanceFormProps): JSX.Element {
  const initialVeh = vehicles.find((v) => v.id === defaultVehicleId) ?? vehicles[0];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues: {
      vehicleId: initialVeh?.id ?? '',
      category: 'Preventive service',
      scheduledDate: REFERENCE_TODAY_ISO,
      odometerKm: initialVeh?.odometerKm ?? 50000,
      serviceProvider: 'Bengaluru Workshop Bay Placeholder',
      estimatedCostInr: 8500,
      status: 'Scheduled',
      description: '',
      relatedIncidentId: '',
    },
  });

  const submitHandler = (values: MaintenanceFormValues): void => {
    onSubmitMaintenance(values);
    reset({
      vehicleId: values.vehicleId,
      category: 'Preventive service',
      scheduledDate: REFERENCE_TODAY_ISO,
      odometerKm: values.odometerKm,
      serviceProvider: 'Bengaluru Workshop Bay Placeholder',
      estimatedCostInr: 8500,
      status: 'Scheduled',
      description: '',
      relatedIncidentId: '',
    });
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral';

  return (
    <form onSubmit={handleSubmit(submitHandler)} noValidate className="fv-card space-y-4 p-5">
      <div className="flex items-center gap-2">
        <Wrench className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold text-navy">
          Schedule Simulated Maintenance Order
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs font-semibold text-navy">
          Vehicle *
          <select {...register('vehicleId')} className={inputClass}>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} · {v.displayName}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-navy">
          Category *
          <select {...register('category')} className={inputClass}>
            {MAINTENANCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-navy">
          Scheduled Date *
          <input type="date" {...register('scheduledDate')} className={inputClass} />
        </label>

        <label className="block text-xs font-semibold text-navy">
          Initial Status *
          <select {...register('status')} className={inputClass}>
            {MAINTENANCE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-navy">
          Odometer (km) *
          <input type="number" {...register('odometerKm')} className={inputClass} />
        </label>

        <label className="block text-xs font-semibold text-navy">
          Estimated Cost (INR) *
          <input type="number" {...register('estimatedCostInr')} className={inputClass} />
        </label>

        <label className="block text-xs font-semibold text-navy">
          Service Provider Placeholder *
          <input {...register('serviceProvider')} className={inputClass} />
        </label>

        <label className="block text-xs font-semibold text-navy">
          Related Incident (optional)
          <input
            {...register('relatedIncidentId')}
            placeholder="e.g., INC-904"
            className={inputClass}
          />
        </label>

        <label className="block text-xs font-semibold text-navy sm:col-span-2 lg:col-span-4">
          Service Work Description *
          <input
            {...register('description')}
            placeholder="Describe simulated inspection, tyre change, or repair scope..."
            className={inputClass}
          />
          {errors.description ? (
            <span className="mt-1 block text-[11px] font-medium text-coral-deep">
              {errors.description.message}
            </span>
          ) : null}
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary text-xs">
          Create Maintenance Record
        </button>
      </div>
    </form>
  );
}
