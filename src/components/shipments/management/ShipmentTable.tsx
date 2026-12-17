import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Ban,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  MessageSquare,
  Pencil,
  Route,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RegistryShipmentStatus, Shipment } from '@/types/shipment.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ETARiskBadge } from './ETARiskBadge';
import type { ShipmentColumnKey } from './ShipmentFilters';
import { ShipmentStatusBadge } from './ShipmentStatusBadge';

export type ShipmentSortKey = 'id' | 'customerName' | 'pickupDate' | 'status' | 'priority';

interface ShipmentTableProps {
  shipments: ReadonlyArray<Shipment>;
  visibleColumns: Readonly<Record<ShipmentColumnKey, boolean>>;
  sortKey: ShipmentSortKey;
  onSortChange: (key: ShipmentSortKey) => void;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onCancelShipment: (shipmentId: string) => { ok: boolean; error?: string };
  onTransitionStatus: (
    shipmentId: string,
    status: RegistryShipmentStatus,
  ) => { ok: boolean; error?: string };
}

export function ShipmentTable({
  shipments,
  visibleColumns,
  sortKey,
  onSortChange,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onCancelShipment,
}: ShipmentTableProps): JSX.Element {
  const [cancelTarget, setCancelTarget] = useState<Shipment | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const renderSort = (label: string, key: ShipmentSortKey) => (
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
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/80">
                <th className="px-3.5 py-3">{renderSort('Shipment ID', 'id')}</th>
                <th className="px-3.5 py-3">{renderSort('Customer', 'customerName')}</th>
                {visibleColumns.category ? (
                  <th className="px-3.5 py-3 text-[11px] font-bold uppercase text-navy-muted">
                    Type
                  </th>
                ) : null}
                {visibleColumns.corridor ? (
                  <th className="px-3.5 py-3 text-[11px] font-bold uppercase text-navy-muted">
                    Origin → Destination
                  </th>
                ) : null}
                {visibleColumns.vehicleDriver ? (
                  <th className="px-3.5 py-3 text-[11px] font-bold uppercase text-navy-muted">
                    Vehicle &amp; Driver
                  </th>
                ) : null}
                {visibleColumns.schedule ? (
                  <th className="px-3.5 py-3">{renderSort('Pickup / Expected', 'pickupDate')}</th>
                ) : null}
                {visibleColumns.eta ? (
                  <th className="px-3.5 py-3 text-[11px] font-bold uppercase text-navy-muted">
                    Current ETA
                  </th>
                ) : null}
                <th className="px-3.5 py-3">{renderSort('Status', 'status')}</th>
                {visibleColumns.etaRisk ? (
                  <th className="px-3.5 py-3 text-[11px] font-bold uppercase text-navy-muted">
                    ETA Risk
                  </th>
                ) : null}
                {visibleColumns.updated ? (
                  <th className="px-3.5 py-3 text-[11px] font-bold uppercase text-navy-muted">
                    Updated
                  </th>
                ) : null}
                <th className="px-3.5 py-3 text-right text-[11px] font-bold uppercase text-navy-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {shipments.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-frost/50">
                  <td className="px-3.5 py-3 font-mono font-bold text-navy">
                    <Link to={`/app/shipments/${s.id}`} className="hover:underline">
                      {s.id}
                    </Link>
                  </td>
                  <td className="px-3.5 py-3">
                    <Link
                      to={`/app/customers/${s.customerId}`}
                      className="font-semibold text-navy hover:underline"
                    >
                      {s.customerName}
                    </Link>
                    <span className="block text-[11px] text-navy-muted">
                      {s.cargo.packageCount} pkgs · {s.cargo.weightValue} {s.cargo.weightUnit}
                    </span>
                  </td>
                  {visibleColumns.category ? (
                    <td className="px-3.5 py-3 text-navy">{s.category}</td>
                  ) : null}
                  {visibleColumns.corridor ? (
                    <td className="px-3.5 py-3 text-navy-muted">
                      <strong className="block text-navy">{s.origin}</strong>
                      <span>→ {s.destination}</span>
                    </td>
                  ) : null}
                  {visibleColumns.vehicleDriver ? (
                    <td className="px-3.5 py-3">
                      <div className="font-mono font-semibold text-navy">
                        {s.assignedVehicleId ? (
                          <Link
                            to={`/app/fleet/${s.assignedVehicleId}`}
                            className="text-powder-deep hover:underline"
                          >
                            {s.assignedVehicleReg}
                          </Link>
                        ) : (
                          'Unassigned'
                        )}
                      </div>
                      <div className="text-[11px] text-navy-muted">
                        {s.assignedDriverName ?? 'No driver'}
                      </div>
                    </td>
                  ) : null}
                  {visibleColumns.schedule ? (
                    <td className="px-3.5 py-3 font-mono text-navy-muted">
                      <div>
                        {s.pickupDate} {s.pickupTime}
                      </div>
                      <div className="text-navy">{s.eta.originalPlannedEta}</div>
                    </td>
                  ) : null}
                  {visibleColumns.eta ? (
                    <td className="px-3.5 py-3 font-mono font-semibold text-navy">
                      {s.eta.currentEstimatedEta}
                    </td>
                  ) : null}
                  <td className="px-3.5 py-3">
                    <ShipmentStatusBadge status={s.status} />
                  </td>
                  {visibleColumns.etaRisk ? (
                    <td className="px-3.5 py-3">
                      <ETARiskBadge risk={s.eta.riskLevel} />
                    </td>
                  ) : null}
                  {visibleColumns.updated ? (
                    <td className="px-3.5 py-3 text-navy-muted">{s.lastUpdatedAt}</td>
                  ) : null}
                  <td className="px-3.5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        to={`/app/shipments/${s.id}`}
                        aria-label={`View shipment ${s.id}`}
                        title="View details"
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to={`/app/shipments/${s.id}/edit`}
                        aria-label={`Edit shipment ${s.id}`}
                        title="Edit shipment"
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to={`/app/shipments/${s.id}?tab=vehicle`}
                        aria-label={`Assign vehicle for ${s.id}`}
                        title="Assign vehicle and driver"
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {s.tripId ? (
                        <Link
                          to={`/app/trips/${s.tripId}`}
                          aria-label={`View trip for ${s.id}`}
                          title="View trip"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <Route className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                      {s.relatedConversationIds.length > 0 ? (
                        <Link
                          to={`/app/conversations/${s.relatedConversationIds[0]}`}
                          aria-label={`View conversation for ${s.id}`}
                          title="View conversations"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                      <Link
                        to={`/app/shipments/${s.id}/delivery`}
                        aria-label={`Delivery confirmation for ${s.id}`}
                        title="Delivery confirmation"
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/app/incidents"
                        aria-label={`Report incident for ${s.id}`}
                        title="Report incident"
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {s.status !== 'Delivered' && s.status !== 'Cancelled' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setCancelTarget(s);
                          }}
                          aria-label={`Cancel shipment ${s.id}`}
                          title="Cancel shipment"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-coral-deep/25 bg-coral-soft/60 text-coral-ink hover:bg-coral-soft"
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 bg-frost/60 px-4 py-3 text-xs text-navy-muted">
          <span>
            Showing {shipments.length} of {totalCount} simulated shipment(s) · Page {page} of{' '}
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
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
            setActionError(null);
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Cancel Simulated Shipment</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-navy-muted">
            {cancelTarget
              ? `Cancel simulated shipment ${cancelTarget.id} (${cancelTarget.customerName}) and release assigned vehicle/driver references?`
              : ''}
          </DialogDescription>
          {actionError ? (
            <div className="mt-3 rounded-xl border border-coral-deep/30 bg-coral-soft/60 p-3 text-xs font-semibold text-coral-ink">
              {actionError}
            </div>
          ) : null}
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy"
            >
              Keep Active
            </button>
            <button
              type="button"
              onClick={() => {
                if (!cancelTarget) return;
                const res = onCancelShipment(cancelTarget.id);
                if (!res.ok) {
                  setActionError(res.error ?? 'Cannot cancel shipment.');
                  return;
                }
                setCancelTarget(null);
              }}
              className="rounded-xl bg-coral px-4 py-2 text-xs font-bold text-navy hover:bg-coral-soft"
            >
              Confirm Cancellation
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
