import { Link } from 'react-router-dom';
import type { Shipment } from '@/types/shipment.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { ShipmentStatusBadge } from '@/components/shipments/management/ShipmentStatusBadge';

interface TripManifestProps {
  shipments: ReadonlyArray<Shipment>;
}

export function TripManifest({ shipments }: TripManifestProps): JSX.Element {
  if (shipments.length === 0) {
    return (
      <EmptyState
        title="No shipments in trip manifest"
        description="Edit this simulated trip to associate cargo shipments."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
            <th className="px-4 py-3">Shipment</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Cargo Weight / Pkgs</th>
            <th className="px-4 py-3">Destination</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/10">
          {shipments.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-3 font-mono font-bold text-navy">
                <Link to={`/app/shipments/${s.id}`} className="hover:underline">
                  {s.id}
                </Link>
              </td>
              <td className="px-4 py-3 font-semibold text-navy">{s.customerName}</td>
              <td className="px-4 py-3 font-mono text-navy">
                {s.cargo.weightValue} {s.cargo.weightUnit} · {s.cargo.packageCount} pkgs
              </td>
              <td className="px-4 py-3 text-navy-muted">{s.destination}</td>
              <td className="px-4 py-3">
                <ShipmentStatusBadge status={s.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
