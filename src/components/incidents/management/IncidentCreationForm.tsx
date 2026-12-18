import { useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Save, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import {
  EXTENDED_INCIDENT_CATEGORIES,
  EXTENDED_INCIDENT_SEVERITIES,
  INCIDENT_CATEGORY_META,
  INCIDENT_SOURCES,
} from '@/data/incidents.mock';
import { incidentFormSchema, type IncidentFormValues } from '@/schemas/incident.schema';
import { findPotentialDuplicateIncidents } from '@/services/mockIncident.service';
import type { Warehouse } from '@/types/customer.types';
import type { Driver } from '@/types/driver.types';
import type { Vehicle } from '@/types/fleet.types';
import type { Incident } from '@/types/incident.types';
import type { Shipment } from '@/types/shipment.types';
import type { Trip } from '@/types/trip.types';

const SIMULATED_OPERATORS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.', 'Unassigned'];

interface IncidentCreationFormProps {
  mode: 'create' | 'edit';
  workspaceId: string;
  initialValues?: IncidentFormValues;
  existingIncidentId?: string;
  allWorkspaceIncidents: ReadonlyArray<Incident>;
  shipments: ReadonlyArray<Shipment>;
  trips: ReadonlyArray<Trip>;
  vehicles: ReadonlyArray<Vehicle>;
  drivers: ReadonlyArray<Driver>;
  warehouses: ReadonlyArray<Warehouse>;
  onSubmitIncident: (values: IncidentFormValues, asDraft: boolean) => void;
}

export function IncidentCreationForm({
  mode,
  workspaceId,
  initialValues,
  existingIncidentId,
  allWorkspaceIncidents,
  shipments,
  trips,
  vehicles,
  drivers,
  warehouses,
  onSubmitIncident,
}: IncidentCreationFormProps): JSX.Element {
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: initialValues ?? {
      title: '',
      category: 'Vehicle breakdown',
      severity: 'High',
      region: 'Tamil Nadu',
      description: '',
      reportedLocation: '',
      reportedTimestamp: '2026-12-16 14:45 IST',
      shipmentId: '',
      tripId: '',
      vehicleId: '',
      driverId: '',
      warehouseId: '',
      source: 'Manual operator report',
      assignedOperator: 'Deepak K.',
      operationalImpact: '',
      supportingNotes: '',
    },
  });

  const watchedCategory = watch('category');
  const watchedShipmentId = watch('shipmentId');
  const watchedVehicleId = watch('vehicleId');
  const watchedDriverId = watch('driverId');

  const categoryMeta = useMemo(
    () => INCIDENT_CATEGORY_META.find((m) => m.category === watchedCategory),
    [watchedCategory],
  );

  const duplicateMatches = useMemo(
    () =>
      findPotentialDuplicateIncidents(allWorkspaceIncidents, workspaceId, {
        shipmentId: watchedShipmentId || null,
        vehicleId: watchedVehicleId || null,
        category: watchedCategory,
        excludeIncidentId: existingIncidentId,
      }),
    [
      allWorkspaceIncidents,
      workspaceId,
      watchedShipmentId,
      watchedVehicleId,
      watchedCategory,
      existingIncidentId,
    ],
  );

  const entityRelationWarning = useMemo(() => {
    if (!watchedShipmentId || !watchedVehicleId) return null;
    const ship = shipments.find((s) => s.id === watchedShipmentId);
    if (ship && ship.assignedVehicleId && ship.assignedVehicleId !== watchedVehicleId) {
      return `Selected shipment ${ship.id} is currently assigned to a different vehicle record; confirm link before submitting.`;
    }
    if (
      watchedDriverId &&
      ship &&
      ship.assignedDriverId &&
      ship.assignedDriverId !== watchedDriverId
    ) {
      return `Selected driver differs from shipment ${ship.id} assigned driver metadata.`;
    }
    return null;
  }, [watchedShipmentId, watchedVehicleId, watchedDriverId, shipments]);

  const inputClass =
    'mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy outline-none focus-visible:border-coral';

  return (
    <form
      onSubmit={handleSubmit((vals) => onSubmitIncident(vals, false))}
      className="space-y-5 text-xs"
      noValidate
    >
      {duplicateMatches.length > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-coral-deep/35 bg-coral-soft/55 p-4 text-coral-ink"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <strong>Potential Duplicate Active Incident Detected:</strong>{' '}
              {duplicateMatches.map((m) => `${m.id} (${m.title})`).join(', ')}. Review active
              records before creating another ticket.
            </div>
          </div>
          <Link to={`/app/incidents/${duplicateMatches[0].id}`} className="font-bold underline">
            Inspect {duplicateMatches[0].id}
          </Link>
        </div>
      ) : null}

      {entityRelationWarning ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/40 bg-powder-soft/50 p-3.5 font-semibold text-navy"
        >
          {entityRelationWarning}
        </div>
      ) : null}

      <div className="fv-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
        <label className="font-semibold text-navy sm:col-span-2">
          Incident Title *
          <input
            {...register('title')}
            placeholder="e.g., Coolant overheat halt near Salem NH-44"
            className={inputClass}
          />
          {errors.title ? (
            <span className="mt-1 block text-[11px] text-coral-deep">{errors.title.message}</span>
          ) : null}
        </label>

        <label className="font-semibold text-navy">
          Incident Category *
          <select {...register('category')} className={inputClass}>
            {EXTENDED_INCIDENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Severity Level *
          <select {...register('severity')} className={inputClass}>
            {EXTENDED_INCIDENT_SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        {categoryMeta ? (
          <div className="rounded-xl border border-navy/10 bg-frost/75 p-3 text-navy-muted sm:col-span-2">
            <strong className="inline-flex items-center gap-1.5 text-navy">
              <ShieldCheck className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
              Playbook Guidance ({categoryMeta.recommendedPlaybookId}):
            </strong>{' '}
            {categoryMeta.description} — <em>{categoryMeta.unverifiedSafetyNote}</em>
          </div>
        ) : null}

        <label className="font-semibold text-navy sm:col-span-2">
          Operational Description *
          <textarea
            rows={3}
            {...register('description')}
            placeholder="Factual description of reported situation..."
            className={inputClass}
          />
          {errors.description ? (
            <span className="mt-1 block text-[11px] text-coral-deep">
              {errors.description.message}
            </span>
          ) : null}
        </label>

        <label className="font-semibold text-navy">
          Reported Location *
          <input
            {...register('reportedLocation')}
            placeholder="NH-44 near Salem Toll"
            className={inputClass}
          />
          {errors.reportedLocation ? (
            <span className="mt-1 block text-[11px] text-coral-deep">
              {errors.reportedLocation.message}
            </span>
          ) : null}
        </label>

        <label className="font-semibold text-navy">
          Reported Timestamp *
          <input {...register('reportedTimestamp')} className={inputClass} />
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
          Incident Source *
          <select {...register('source')} className={inputClass}>
            {INCIDENT_SOURCES.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Related Shipment
          <select {...register('shipmentId')} className={inputClass}>
            <option value="">None / Unlinked</option>
            {shipments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.origin} → {s.destination}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Related Vehicle
          <select {...register('vehicleId')} className={inputClass}>
            <option value="">None / Unlinked</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} · {v.vehicleType}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Related Driver
          <select {...register('driverId')} className={inputClass}>
            <option value="">None / Unlinked</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} ({d.driverCode})
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Related Trip
          <select {...register('tripId')} className={inputClass}>
            <option value="">None / Unlinked</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} · {t.tripName}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Related Warehouse / Depot
          <select {...register('warehouseId')} className={inputClass}>
            <option value="">None / Corridor</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.city})
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Assigned Operator *
          <select {...register('assignedOperator')} className={inputClass}>
            {SIMULATED_OPERATORS.map((op) => (
              <option key={op} value={op}>
                {op}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy sm:col-span-2">
          Operational Impact *
          <input
            {...register('operationalImpact')}
            placeholder="e.g., +95m delay on delivery window unless recovery truck dispatches"
            className={inputClass}
          />
          {errors.operationalImpact ? (
            <span className="mt-1 block text-[11px] text-coral-deep">
              {errors.operationalImpact.message}
            </span>
          ) : null}
        </label>

        <label className="font-semibold text-navy sm:col-span-2">
          Supporting Demonstration Notes
          <textarea rows={2} {...register('supportingNotes')} className={inputClass} />
        </label>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Link
          to="/app/incidents"
          className="inline-flex min-h-[38px] items-center rounded-xl border border-navy/15 bg-surface px-4 font-semibold text-navy hover:bg-powder-soft"
        >
          Cancel
        </Link>
        {mode === 'create' ? (
          <button
            type="button"
            onClick={handleSubmit((vals) => onSubmitIncident(vals, true))}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-navy/15 bg-frost px-4 font-semibold text-navy hover:bg-powder-soft"
          >
            Save Draft Incident
          </button>
        ) : null}
        <button type="submit" className="btn-primary min-h-[38px] gap-1.5 text-xs">
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {mode === 'create' ? 'Submit Simulated Incident' : 'Update Incident Record'}
        </button>
      </div>
    </form>
  );
}
