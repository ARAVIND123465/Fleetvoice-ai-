import { useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import { calculateWarehouseMetrics } from '@/services/mockTracking.service';
import type { Warehouse } from '@/types/customer.types';
import type { LocationAlert } from '@/types/locationAlert.types';
import type { WarehouseArrival } from '@/types/tracking.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WarehouseQueuePanelProps {
  warehouses: ReadonlyArray<Warehouse>;
  queue: ReadonlyArray<WarehouseArrival>;
  alerts: ReadonlyArray<LocationAlert>;
}

export function WarehouseQueuePanel({
  warehouses,
  queue,
  alerts,
}: WarehouseQueuePanelProps): JSX.Element {
  const [initiatedCallNotice, setInitiatedCallNotice] = useState<string | null>(null);

  return (
    <div className="space-y-6 text-xs">
      {initiatedCallNotice ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-success/25 bg-success-soft p-3.5 font-semibold text-success"
        >
          <span>{initiatedCallNotice}</span>
          <Link to="/demo" className="underline">
            Open Voice Simulator
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {warehouses.map((wh) => {
          const metrics = calculateWarehouseMetrics(wh.id, queue, alerts);
          return (
            <div key={wh.id} className="fv-card space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    to={`/app/warehouses/${wh.id}`}
                    className="font-display text-base font-semibold text-navy hover:underline"
                  >
                    {wh.name}
                  </Link>
                  <p className="text-navy-muted">
                    {wh.city}, {wh.state} · {wh.locationType}
                  </p>
                </div>
                <StatusBadge tone={metrics.waitingAlerts > 0 ? 'coral' : 'success'}>
                  {metrics.waitingAlerts} alert(s)
                </StatusBadge>
              </div>

              <dl className="grid grid-cols-3 gap-2 border-t border-navy/10 pt-3">
                <div>
                  <dt className="text-[10px] uppercase text-navy-muted">Expected / Arrived</dt>
                  <dd className="font-mono font-bold text-navy">
                    {metrics.expectedCount} / {metrics.arrivedCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-navy-muted">Wait / Load / Unload</dt>
                  <dd className="font-mono font-bold text-navy">
                    {metrics.waitingCount} / {metrics.loadingCount} / {metrics.unloadingCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-navy-muted">Avg Sim Wait</dt>
                  <dd className="font-mono font-bold text-coral-deep">
                    {metrics.avgWaitingMinutes}m
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>

      <div className="fv-card overflow-hidden">
        <div className="border-b border-navy/10 bg-frost/80 px-4 py-3 font-display text-base font-semibold text-navy">
          Warehouse Dock &amp; Waiting Queue (Simulated)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/50 text-[11px] font-bold uppercase text-navy-muted">
                <th className="px-3.5 py-2.5">Warehouse</th>
                <th className="px-3.5 py-2.5">Vehicle &amp; Driver</th>
                <th className="px-3.5 py-2.5">Shipment</th>
                <th className="px-3.5 py-2.5">Arrived</th>
                <th className="px-3.5 py-2.5">Waiting Duration</th>
                <th className="px-3.5 py-2.5">Dock Status</th>
                <th className="px-3.5 py-2.5 text-right">Voice Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {queue.map((item) => (
                <tr key={item.id} className="hover:bg-frost/50">
                  <td className="px-3.5 py-3 font-semibold text-navy">{item.warehouseName}</td>
                  <td className="px-3.5 py-3">
                    <Link
                      to={`/app/tracking/vehicles/${item.vehicleId}`}
                      className="font-mono font-bold text-powder-deep hover:underline"
                    >
                      {item.vehicleReg}
                    </Link>
                    <div className="text-navy-muted">{item.driverName}</div>
                  </td>
                  <td className="px-3.5 py-3 font-mono text-navy">{item.shipmentId}</td>
                  <td className="px-3.5 py-3 font-mono text-navy-muted">{item.arrivalTimestamp}</td>
                  <td className="px-3.5 py-3 font-mono font-bold text-coral-deep">
                    {item.waitingMinutes} min
                  </td>
                  <td className="px-3.5 py-3">
                    <StatusBadge
                      tone={
                        item.handlingStatus === 'Waiting'
                          ? 'coral'
                          : item.handlingStatus === 'Done'
                            ? 'success'
                            : 'navy'
                      }
                    >
                      {item.handlingStatus}
                    </StatusBadge>
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Link
                        to={`/app/conversations/${item.conversationId}`}
                        className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                      >
                        Conversation
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setInitiatedCallNotice(
                            `Prepared simulated warehouse bay inquiry for ${item.vehicleReg} at ${item.warehouseName} (no live operator dialed).`,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                      >
                        <PhoneCall className="h-3 w-3" aria-hidden="true" />
                        Simulate Coord Call
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
