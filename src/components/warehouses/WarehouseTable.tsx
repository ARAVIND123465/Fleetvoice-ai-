import { Building2, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Warehouse } from '@/types/customer.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WarehouseTableProps {
  warehouses: ReadonlyArray<Warehouse>;
}

export function WarehouseTable({ warehouses }: WarehouseTableProps): JSX.Element {
  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
              <th className="px-3.5 py-3">Location ID &amp; Name</th>
              <th className="px-3.5 py-3">Type</th>
              <th className="px-3.5 py-3">City &amp; Region</th>
              <th className="px-3.5 py-3">Operating Hours</th>
              <th className="px-3.5 py-3">Demo Contact</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {warehouses.map((w) => (
              <tr key={w.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3">
                  <Link
                    to={`/app/warehouses/${w.id}`}
                    className="flex items-center gap-1.5 font-mono font-bold text-navy hover:underline"
                  >
                    <Building2 className="h-3.5 w-3.5 text-navy-muted" aria-hidden="true" />
                    {w.id}
                  </Link>
                  <strong className="block text-navy">{w.name}</strong>
                </td>
                <td className="px-3.5 py-3 text-navy">{w.locationType}</td>
                <td className="px-3.5 py-3 text-navy-muted">
                  {w.city}, {w.state} ({w.region})
                </td>
                <td className="px-3.5 py-3 font-mono text-navy">{w.operatingHours}</td>
                <td className="px-3.5 py-3 text-navy-muted">{w.demoContactDetails}</td>
                <td className="px-3.5 py-3">
                  <StatusBadge tone={w.status === 'Congested' ? 'coral' : 'success'}>
                    {w.status}
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-3 text-right">
                  <Link
                    to={`/app/warehouses/${w.id}`}
                    aria-label={`View warehouse ${w.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
