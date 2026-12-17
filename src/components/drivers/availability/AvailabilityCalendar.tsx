import { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { DRIVER_AVAILABILITY_STATUSES } from '@/data/drivers.mock';
import { REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import type { Driver, DriverAvailability, DriverAvailabilityPeriod } from '@/types/driver.types';
import { DriverAvailabilityBadge } from '../management/DriverAvailabilityBadge';

interface AvailabilityCalendarProps {
  drivers: ReadonlyArray<Driver>;
  onUpdateAvailability: (driverId: string, availability: DriverAvailability) => void;
  onAddSchedulePeriod: (driverId: string, period: Omit<DriverAvailabilityPeriod, 'id'>) => void;
  onRemoveSchedulePeriod: (driverId: string, periodId: string) => void;
}

export function AvailabilityCalendar({
  drivers,
  onUpdateAvailability,
  onAddSchedulePeriod,
  onRemoveSchedulePeriod,
}: AvailabilityCalendarProps): JSX.Element {
  const [selectedDriverId, setSelectedDriverId] = useState(drivers[0]?.id ?? '');
  const [periodType, setPeriodType] = useState<DriverAvailabilityPeriod['type']>('Shift window');
  const [startDate, setStartDate] = useState(REFERENCE_TODAY_ISO);
  const [endDate, setEndDate] = useState('2026-12-20');
  const [note, setNote] = useState('');

  const handleAddPeriod = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!selectedDriverId || !note.trim()) return;
    onAddSchedulePeriod(selectedDriverId, {
      type: periodType,
      startDate,
      endDate,
      note: note.trim(),
    });
    setNote('');
  };

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="rounded-2xl border border-navy/15 bg-powder-soft/50 p-3.5 text-xs text-navy"
      >
        <strong>Driver Safety &amp; Simulation Notice:</strong> Availability windows are simulated
        schedule aids only. This module does not certify regulatory HOS/driving-hours compliance and
        should never be used to extend driving shifts when a driver reports fatigue or safety
        concerns.
      </div>

      <form onSubmit={handleAddPeriod} className="fv-card space-y-4 p-5 text-xs">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-navy">
            Configure Simulated Shift or Leave Window
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="font-semibold text-navy">
            Driver
            <select
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} ({d.availability})
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            Window Type
            <select
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value as DriverAvailabilityPeriod['type'])}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            >
              <option value="Shift window">Shift window</option>
              <option value="Scheduled leave">Scheduled leave</option>
              <option value="Rest interval">Rest interval</option>
            </select>
          </label>

          <label className="font-semibold text-navy">
            Start Date
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            />
          </label>

          <label className="font-semibold text-navy">
            End Date
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            />
          </label>

          <label className="font-semibold text-navy">
            Schedule Note
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Rest break or leave block"
              className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Schedule Window
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {drivers.map((d) => (
          <div key={d.id} className="fv-card space-y-3 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
              <div>
                <strong className="text-sm font-bold text-navy">{d.fullName}</strong>
                <span className="ml-2 font-mono text-navy-muted">{d.driverCode}</span>
              </div>
              <div className="flex items-center gap-2">
                <DriverAvailabilityBadge availability={d.availability} />
                <select
                  aria-label={`Set status for ${d.fullName}`}
                  value={d.availability}
                  onChange={(e) => onUpdateAvailability(d.id, e.target.value as DriverAvailability)}
                  className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs font-semibold text-navy"
                >
                  {DRIVER_AVAILABILITY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {d.schedulePeriods.length === 0 ? (
              <p className="text-navy-muted">No scheduled windows recorded in current snapshot.</p>
            ) : (
              <ul className="space-y-2">
                {d.schedulePeriods.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/75 px-3 py-2"
                  >
                    <div>
                      <strong className="text-navy">{p.type}</strong> ·{' '}
                      <span className="font-mono text-navy-muted">
                        {p.startDate} → {p.endDate}
                      </span>
                      <div className="text-[11px] text-navy-muted">{p.note}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveSchedulePeriod(d.id, p.id)}
                      aria-label={`Remove window for ${d.fullName}`}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-navy/15 bg-surface text-navy-muted hover:text-coral-deep"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
