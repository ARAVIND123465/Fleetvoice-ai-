import { zodResolver } from '@hookform/resolvers/zod';
import { Radar, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { GEOFENCE_TYPES } from '@/data/geofences.mock';
import { TRACKING_CITY_HUBS } from '@/data/tracking.mock';
import { geofenceFormSchema, type GeofenceFormValues } from '@/schemas/geofence.schema';
import { radiusKmToPx } from '@/services/mockGeofence.service';
import type { Warehouse } from '@/types/customer.types';
import type { Geofence } from '@/types/geofence.types';

interface GeofenceEditorProps {
  mode: 'create' | 'edit';
  initialGeofence?: Geofence;
  warehouses: ReadonlyArray<Warehouse>;
  onSubmitGeofence: (values: GeofenceFormValues) => void;
}

export function GeofenceEditor({
  mode,
  initialGeofence,
  warehouses,
  onSubmitGeofence,
}: GeofenceEditorProps): JSX.Element {
  const navigate = useNavigate();

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<GeofenceFormValues>({
    resolver: zodResolver(geofenceFormSchema),
    defaultValues: initialGeofence
      ? {
          name: initialGeofence.name,
          geofenceType: initialGeofence.geofenceType,
          centerLabel: initialGeofence.centerLabel,
          centerX: initialGeofence.centerX,
          centerY: initialGeofence.centerY,
          radiusKm: initialGeofence.radiusKm,
          region: initialGeofence.region,
          relatedWarehouseId: initialGeofence.relatedWarehouseId ?? '',
          enabled: initialGeofence.enabled,
          alertOnEntry: initialGeofence.alertOnEntry,
          alertOnExit: initialGeofence.alertOnExit,
          waitingThresholdMin: initialGeofence.waitingThresholdMin,
        }
      : {
          name: '',
          geofenceType: 'Warehouse',
          centerLabel: 'Coimbatore Hub',
          centerX: 196,
          centerY: 274,
          radiusKm: 18,
          region: 'Tamil Nadu',
          relatedWarehouseId: warehouses[0]?.id ?? '',
          enabled: true,
          alertOnEntry: true,
          alertOnExit: true,
          waitingThresholdMin: 30,
        },
  });

  const cx = Number(watch('centerX') || 215);
  const cy = Number(watch('centerY') || 158);
  const rKm = Number(watch('radiusKm') || 15);
  const geofenceType = watch('geofenceType');
  const previewRadiusPx = radiusKmToPx(rKm);

  const applyCityPreset = (cityId: string): void => {
    const city = TRACKING_CITY_HUBS.find((c) => c.id === cityId);
    if (!city) return;
    setValue('centerLabel', city.name);
    setValue('centerX', city.x);
    setValue('centerY', city.y);
    setValue('region', city.region);
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy';

  return (
    <form
      onSubmit={handleSubmit(onSubmitGeofence)}
      noValidate
      className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.9fr]"
    >
      <div className="fv-card space-y-4 p-5 text-xs">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-navy">
            {mode === 'create' ? 'Configure Simulated Geofence' : 'Update Geofence Settings'}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="font-semibold text-navy sm:col-span-2">
            Geofence Name *
            <input
              {...register('name')}
              placeholder="Coimbatore Industrial Staging Perimeter"
              className={inputClass}
            />
            {errors.name ? (
              <span className="mt-1 block text-[11px] text-coral-deep">{errors.name.message}</span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Geofence Type *
            <select {...register('geofenceType')} className={inputClass}>
              {GEOFENCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            City / Corridor Preset
            <select
              onChange={(e) => applyCityPreset(e.target.value)}
              defaultValue=""
              className={inputClass}
            >
              <option value="" disabled>
                Choose South India hub...
              </option>
              {TRACKING_CITY_HUBS.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name} ({city.x}, {city.y})
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            Center Location Label *
            <input {...register('centerLabel')} className={inputClass} />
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
            Schematic Center X (40–500) *
            <input type="number" {...register('centerX')} className={inputClass} />
            {errors.centerX ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.centerX.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Schematic Center Y (30–360) *
            <input type="number" {...register('centerY')} className={inputClass} />
            {errors.centerY ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.centerY.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Radius (km · 1–150) *
            <input type="number" {...register('radiusKm')} className={inputClass} />
            {errors.radiusKm ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.radiusKm.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Waiting Threshold (minutes) *
            <input type="number" {...register('waitingThresholdMin')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Related Warehouse / Depot (optional)
            <select {...register('relatedWarehouseId')} className={inputClass}>
              <option value="">None (Corridor zone)</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.city})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 font-semibold text-navy">
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('enabled')} className="h-4 w-4 rounded" />
            <span>Geofence Enabled</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('alertOnEntry')} className="h-4 w-4 rounded" />
            <span>Alert on Entry</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('alertOnExit')} className="h-4 w-4 rounded" />
            <span>Alert on Exit</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3">
          <button
            type="button"
            onClick={() => navigate('/app/tracking/geofences')}
            className="rounded-xl border border-navy/15 bg-surface px-4 py-2 text-xs font-semibold text-navy"
          >
            Cancel
          </button>
          <button type="submit" className="btn-primary gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {mode === 'create' ? 'Save Simulated Geofence' : 'Update Geofence'}
          </button>
        </div>
      </div>

      <div className="fv-card flex flex-col justify-between p-5 text-xs">
        <div>
          <h3 className="font-display text-lg font-semibold text-navy">
            Circular Boundary Preview (Illustrative)
          </h3>
          <p className="mt-1 text-navy-muted">
            Preview updates live as coordinates or radius change. All boundaries remain strictly
            simulated.
          </p>
        </div>

        <div className="my-4 overflow-hidden rounded-2xl border border-navy/10 bg-frost/80">
          <svg
            viewBox="0 0 540 390"
            role="img"
            aria-label="Geofence boundary preview"
            className="h-[290px] w-full"
          >
            {TRACKING_CITY_HUBS.map((city) => (
              <g key={city.id} transform={`translate(${city.x}, ${city.y})`}>
                <circle r="3.5" fill="var(--fv-muted)" />
                <text x="6" y="3" fill="var(--fv-muted)" fontSize="9.5">
                  {city.name}
                </text>
              </g>
            ))}
            <circle
              cx={cx}
              cy={cy}
              r={previewRadiusPx}
              fill={
                geofenceType === 'Restricted operational zone'
                  ? 'var(--fv-coral)'
                  : 'var(--fv-powder-deep)'
              }
              fillOpacity="0.2"
              stroke={
                geofenceType === 'Restricted operational zone'
                  ? 'var(--fv-coral-deep)'
                  : 'var(--fv-navy)'
              }
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            <circle cx={cx} cy={cy} r="4.5" fill="var(--fv-navy)" />
          </svg>
        </div>

        <div className="rounded-xl border border-navy/10 bg-frost/75 p-3 font-mono text-navy">
          Center: ({cx}, {cy}) · Radius: {rKm} km
        </div>
      </div>
    </form>
  );
}
