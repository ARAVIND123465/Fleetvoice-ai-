import { useState } from 'react';
import {
  Archive,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  MessageSquare,
  Pencil,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DRIVER_AVAILABILITY_STATUSES } from '@/data/drivers.mock';
import type { Driver, DriverAvailability } from '@/types/driver.types';
import { DocumentExpiryBadge } from '@/components/fleet/vehicles/DocumentExpiryBadge';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { DriverAvailabilityBadge } from './DriverAvailabilityBadge';

export type DriverSortKey = 'driverCode' | 'fullName' | 'preferredLanguage' | 'availability';

interface DriverTableProps {
  drivers: ReadonlyArray<Driver>;
  vehicleRegById: Readonly<Record<string, string>>;
  sortKey: DriverSortKey;
  onSortChange: (key: DriverSortKey) => void;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onChangeAvailability: (driverId: string, availability: DriverAvailability) => void;
  onArchiveDriver: (driverId: string) => { ok: boolean; error?: string };
}

export function DriverTable({
  drivers,
  vehicleRegById,
  sortKey,
  onSortChange,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onChangeAvailability,
  onArchiveDriver,
}: DriverTableProps): JSX.Element {
  const [confirmArchiveTarget, setConfirmArchiveTarget] = useState<Driver | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const renderSort = (label: string, key: DriverSortKey) => (
    <button
      type="button"
      onClick={() => onSortChange(key)}
      className="inline-flex items-center gap-1 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted hover:text-navy"
    >
      <span>{label}</span>
      <ArrowUpDown
        className={`h-3 w-3 ${sortKey === key ? 'text-coral-deep' : 'opacity-60'}`}
        aria-hidden="true"
      />
    </button>
  );

  return (
    <>
      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/80">
                <th className="px-3.5 py-3">{renderSort('Driver ID', 'driverCode')}</th>
                <th className="px-3.5 py-3">{renderSort('Driver Name', 'fullName')}</th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Demo Contact
                </th>
                <th className="px-3.5 py-3">{renderSort('Language', 'preferredLanguage')}</th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Assigned Vehicle
                </th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Shipment
                </th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Region
                </th>
                <th className="px-3.5 py-3">{renderSort('Availability', 'availability')}</th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  License Status
                </th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Last Check-in
                </th>
                <th className="px-3.5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {drivers.map((d) => {
                const vehicleReg = d.assignedVehicleId
                  ? (vehicleRegById[d.assignedVehicleId] ?? d.assignedVehicleId)
                  : null;
                return (
                  <tr key={d.id} className="transition-colors hover:bg-frost/50">
                    <td className="px-3.5 py-3 font-mono font-bold text-navy">{d.driverCode}</td>
                    <td className="px-3.5 py-3">
                      <Link
                        to={`/app/drivers/${d.id}`}
                        className="font-semibold text-navy hover:underline"
                      >
                        {d.fullName}
                      </Link>
                      <span className="block text-[11px] text-navy-muted">
                        {d.licenseCategory} · {d.employmentType}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-navy-muted">{d.demoPhone}</td>
                    <td className="px-3.5 py-3 font-semibold text-navy">{d.preferredLanguage}</td>
                    <td className="px-3.5 py-3">
                      {d.assignedVehicleId ? (
                        <Link
                          to={`/app/fleet/${d.assignedVehicleId}`}
                          className="font-mono font-semibold text-powder-deep hover:underline"
                        >
                          {vehicleReg}
                        </Link>
                      ) : (
                        <span className="text-navy-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 font-mono">
                      {d.currentShipmentId ? (
                        <Link
                          to={`/app/shipments/${d.currentShipmentId}`}
                          className="font-semibold text-navy hover:underline"
                        >
                          {d.currentShipmentId}
                        </Link>
                      ) : (
                        <span className="text-navy-muted">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-navy-muted">{d.region}</td>
                    <td className="px-3.5 py-3">
                      <div className="flex flex-col gap-1">
                        <DriverAvailabilityBadge availability={d.availability} />
                        <select
                          aria-label={`Change availability for ${d.fullName}`}
                          value={d.availability}
                          onChange={(e) =>
                            onChangeAvailability(d.id, e.target.value as DriverAvailability)
                          }
                          className="h-7 rounded-lg border border-navy/15 bg-frost px-1.5 text-[11px] font-semibold text-navy"
                        >
                          {DRIVER_AVAILABILITY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-3.5 py-3">
                      <DocumentExpiryBadge expiryDate={d.licenseExpiry} />
                    </td>
                    <td className="px-3.5 py-3 text-navy-muted">{d.lastCheckInAt}</td>
                    <td className="px-3.5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/app/drivers/${d.id}`}
                          aria-label={`View profile for ${d.fullName}`}
                          title="View driver"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/drivers/${d.id}/edit`}
                          aria-label={`Edit ${d.fullName}`}
                          title="Edit driver"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/fleet/assignments?driverId=${d.id}`}
                          aria-label={`Assign vehicle to ${d.fullName}`}
                          title="Assign vehicle"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/drivers/check-ins?driverId=${d.id}`}
                          aria-label={`View check-in history for ${d.fullName}`}
                          title="Check-in history"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/drivers/${d.id}?tab=conversations`}
                          aria-label={`View conversations for ${d.fullName}`}
                          title="Conversation history"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setArchiveError(null);
                            setConfirmArchiveTarget(d);
                          }}
                          aria-label={`Archive ${d.fullName}`}
                          title="Archive driver"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-coral-deep/25 bg-coral-soft/60 text-coral-ink hover:bg-coral-soft"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 bg-frost/60 px-4 py-3 text-xs text-navy-muted">
          <span>
            Showing {drivers.length} of {totalCount} simulated driver(s) · Page {page} of{' '}
            {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy disabled:opacity-45"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <Dialog
        open={confirmArchiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmArchiveTarget(null);
            setArchiveError(null);
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Archive Driver Profile</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-navy-muted">
            {confirmArchiveTarget
              ? `Archive simulated driver ${confirmArchiveTarget.fullName} (${confirmArchiveTarget.driverCode})? Active vehicle assignments must be ended first.`
              : ''}
          </DialogDescription>

          {archiveError ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-coral-deep/30 bg-coral-soft/60 p-3 text-xs font-semibold text-coral-ink"
            >
              {archiveError}
            </div>
          ) : null}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmArchiveTarget(null)}
              className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!confirmArchiveTarget) return;
                const res = onArchiveDriver(confirmArchiveTarget.id);
                if (!res.ok) {
                  setArchiveError(res.error ?? 'Unable to archive driver.');
                  return;
                }
                setConfirmArchiveTarget(null);
              }}
              className="rounded-xl bg-coral px-4 py-2 text-xs font-bold text-navy hover:bg-coral-soft"
            >
              Confirm Archive
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
