import type { ShipmentImportRowValidation } from '@/types/shipment.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ImportValidationTableProps {
  rows: ReadonlyArray<ShipmentImportRowValidation>;
}

export function ImportValidationTable({ rows }: ImportValidationTableProps): JSX.Element {
  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
              <th className="px-3.5 py-2.5">Row</th>
              <th className="px-3.5 py-2.5">Shipment ID</th>
              <th className="px-3.5 py-2.5">Customer</th>
              <th className="px-3.5 py-2.5">Route</th>
              <th className="px-3.5 py-2.5">Qty / Weight</th>
              <th className="px-3.5 py-2.5">Validation Status</th>
              <th className="px-3.5 py-2.5">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {rows.map((r) => (
              <tr key={r.rowIndex} className="hover:bg-frost/50">
                <td className="px-3.5 py-2.5 font-mono text-navy-muted">#{r.rowIndex}</td>
                <td className="px-3.5 py-2.5 font-mono font-bold text-navy">
                  {r.shipmentId || '—'}
                </td>
                <td className="px-3.5 py-2.5 font-semibold text-navy">{r.customerName || '—'}</td>
                <td className="px-3.5 py-2.5 text-navy-muted">
                  {r.origin || '—'} → {r.destination || '—'}
                </td>
                <td className="px-3.5 py-2.5 font-mono text-navy">
                  {r.packageCount} pkgs · {r.weightKg} kg
                </td>
                <td className="px-3.5 py-2.5">
                  <StatusBadge tone={r.valid ? 'success' : 'coral'}>
                    {r.valid ? 'Valid' : r.isDuplicate ? 'Duplicate' : 'Error'}
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-2.5 text-coral-ink">
                  {r.valid ? 'Ready to import cleanly' : r.errors.join('; ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
