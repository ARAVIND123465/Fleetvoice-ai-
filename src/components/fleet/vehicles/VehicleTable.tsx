import { useState } from 'react';
import {
  Archive,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  History,
  Package,
  Pencil,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Vehicle } from '@/types/fleet.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { VehicleStatusBadge } from './VehicleStatusBadge';

export type VehicleSortKey =
  | 'registrationNumber'
  | 'displayName'
  | 'vehicleType'
  | 'status'
  | 'odometerKm'
  | 'nextServiceDate';

interface VehicleTableProps {
  vehicles: ReadonlyArray<Vehicle>;
  driverNameById: Readonly<Record<string, string>>;
  sortKey: VehicleSortKey;
  sortDir: 'asc' | 'desc';
  onSortChange: (key: VehicleSortKey) => void;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onArchiveVehicle: (vehicleId: string) => { ok: boolean; error?: string };
}

export function VehicleTable({
  vehicles,
  driverNameById,
  sortKey,
  onSortChange,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onArchiveVehicle,
}: VehicleTableProps): JSX.Element {
  const [confirmTarget, setConfirmTarget] = useState<Vehicle | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const renderSortHeader = (label: string, key: VehicleSortKey) => (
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
                <th className="px-3.5 py-3">
                  {renderSortHeader('Registration', 'registrationNumber')}
                </th>
                <th className="px-3.5 py-3">{renderSortHeader('Vehicle Name', 'displayName')}</th>
                <th className="px-3.5 py-3">{renderSortHeader('Type', 'vehicleType')}</th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Assigned Driver
                </th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Location
                </th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Shipment
                </th>
                <th className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Ownership
                </th>
                <th className="px-3.5 py-3">{renderSortHeader('Status', 'status')}</th>
                <th className="px-3.5 py-3">{renderSortHeader('Odometer', 'odometerKm')}</th>
                <th className="px-3.5 py-3">
                  {renderSortHeader('Next Service', 'nextServiceDate')}
                </th>
                <th className="px-3.5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {vehicles.map((v) => {
                const assignedName = v.assignedDriverId
                  ? (driverNameById[v.assignedDriverId] ?? v.assignedDriverId)
                  : null;
                return (
                  <tr key={v.id} className="transition-colors hover:bg-frost/50">
                    <td className="px-3.5 py-3 font-mono font-bold text-navy">
                      <Link to={`/app/fleet/${v.id}`} className="hover:underline">
                        {v.registrationNumber}
                      </Link>
                    </td>
                    <td className="px-3.5 py-3">
                      <strong className="block font-semibold text-navy">{v.displayName}</strong>
                      <span className="text-[11px] text-navy-muted">
                        {v.manufacturer} · {v.loadCapacity} {v.capacityUnit}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 font-medium text-navy">{v.vehicleType}</td>
                    <td className="px-3.5 py-3">
                      {v.assignedDriverId ? (
                        <Link
                          to={`/app/drivers/${v.assignedDriverId}`}
                          className="font-semibold text-powder-deep hover:underline"
                        >
                          {assignedName}
                        </Link>
                      ) : (
                        <span className="text-navy-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-navy-muted">{v.currentLocation}</td>
                    <td className="px-3.5 py-3">
                      {v.currentShipmentId ? (
                        <Link
                          to={`/app/shipments/${v.currentShipmentId}`}
                          className="inline-flex items-center gap-1 font-mono font-semibold text-navy hover:underline"
                        >
                          <Package className="h-3 w-3 text-coral-deep" aria-hidden="true" />
                          {v.currentShipmentId}
                        </Link>
                      ) : (
                        <span className="text-navy-muted">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-navy-muted">{v.ownershipType}</td>
                    <td className="px-3.5 py-3">
                      <VehicleStatusBadge status={v.status} />
                    </td>
                    <td className="px-3.5 py-3 font-mono text-navy">
                      {v.odometerKm.toLocaleString()} km
                    </td>
                    <td className="px-3.5 py-3 font-mono text-navy-muted">{v.nextServiceDate}</td>
                    <td className="px-3.5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/app/fleet/${v.id}`}
                          aria-label={`View details for ${v.registrationNumber}`}
                          title="View details"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/fleet/${v.id}/edit`}
                          aria-label={`Edit ${v.registrationNumber}`}
                          title="Edit vehicle"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/fleet/assignments?vehicleId=${v.id}`}
                          aria-label={`Assign driver to ${v.registrationNumber}`}
                          title="Assign driver"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/fleet/maintenance?vehicleId=${v.id}`}
                          aria-label={`Schedule maintenance for ${v.registrationNumber}`}
                          title="Schedule maintenance"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          to={`/app/fleet/${v.id}?tab=activity`}
                          aria-label={`View activity history for ${v.registrationNumber}`}
                          title="Activity history"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setArchiveError(null);
                            setConfirmTarget(v);
                          }}
                          aria-label={`Archive ${v.registrationNumber}`}
                          title="Archive vehicle"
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
            Showing {vehicles.length} of {totalCount} simulated vehicle(s) · Page {page} of{' '}
            {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label="Previous fleet page"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label="Next fleet page"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy disabled:opacity-45"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmTarget(null);
            setArchiveError(null);
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Archive Vehicle</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-navy-muted">
            {confirmTarget
              ? `Confirm archiving simulated vehicle ${confirmTarget.registrationNumber} (${confirmTarget.displayName}). Vehicles with active shipments or assignments cannot be archived until resolved.`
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
              onClick={() => {
                setConfirmTarget(null);
                setArchiveError(null);
              }}
              className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!confirmTarget) return;
                const result = onArchiveVehicle(confirmTarget.id);
                if (!result.ok) {
                  setArchiveError(result.error ?? 'Unable to archive vehicle.');
                  return;
                }
                setConfirmTarget(null);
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
