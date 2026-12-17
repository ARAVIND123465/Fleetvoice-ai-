import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { WAREHOUSE_LOCATION_TYPES } from '@/data/warehouses.mock';
import { warehouseFormSchema, type WarehouseFormValues } from '@/schemas/shipment.schema';

interface WarehouseFormProps {
  onAddWarehouse: (values: WarehouseFormValues) => void;
}

export function WarehouseForm({ onAddWarehouse }: WarehouseFormProps): JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseFormSchema),
    defaultValues: {
      name: '',
      locationType: 'Warehouse',
      demoAddress: 'Plot 12, Industrial Estate Placeholder (Demo)',
      city: 'Bengaluru',
      state: 'Karnataka',
      region: 'Karnataka & South',
      operatingHours: '06:00 – 22:00 IST',
      demoContactDetails: 'Dock Desk Placeholder · +91-80-4111-0999 (Demo)',
      loadingInstructions: 'Standard pallet bay check-in via gate supervisor.',
    },
  });

  const handleValid = (values: WarehouseFormValues): void => {
    onAddWarehouse(values);
    reset();
  };

  const inputClass =
    'mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-xs text-navy';

  return (
    <form onSubmit={handleSubmit(handleValid)} noValidate className="fv-card space-y-4 p-5 text-xs">
      <h2 className="font-display text-lg font-semibold text-navy">
        Add Simulated Location / Depot
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="font-semibold text-navy">
          Location Name *
          <input {...register('name')} placeholder="Whitefield Hub" className={inputClass} />
          {errors.name ? (
            <span className="mt-1 block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="font-semibold text-navy">
          Location Type *
          <select {...register('locationType')} className={inputClass}>
            {WAREHOUSE_LOCATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          City *
          <input {...register('city')} className={inputClass} />
        </label>

        <label className="font-semibold text-navy">
          State *
          <input {...register('state')} className={inputClass} />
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
          Operating Hours *
          <input {...register('operatingHours')} className={inputClass} />
        </label>

        <label className="font-semibold text-navy">
          Demo Contact Details *
          <input {...register('demoContactDetails')} className={inputClass} />
        </label>

        <label className="font-semibold text-navy">
          Demo Address *
          <input {...register('demoAddress')} className={inputClass} />
        </label>

        <label className="font-semibold text-navy sm:col-span-2 lg:col-span-4">
          Loading / Unloading Instructions *
          <input {...register('loadingInstructions')} className={inputClass} />
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Simulated Location
        </button>
      </div>
    </form>
  );
}
