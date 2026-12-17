import { Archive, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Customer } from '@/types/customer.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface CustomerTableProps {
  customers: ReadonlyArray<Customer>;
  shipmentCountsByCustomer: Readonly<Record<string, { active: number; completed: number }>>;
  onArchiveCustomer: (customerId: string) => void;
}

export function CustomerTable({
  customers,
  shipmentCountsByCustomer,
  onArchiveCustomer,
}: CustomerTableProps): JSX.Element {
  if (customers.length === 0) {
    return (
      <EmptyState
        title="No matching customers"
        description="Add a fictional demonstration customer or adjust search filters."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
              <th className="px-3.5 py-3">Customer ID &amp; Name</th>
              <th className="px-3.5 py-3">Demo Contact</th>
              <th className="px-3.5 py-3">Category</th>
              <th className="px-3.5 py-3">Language</th>
              <th className="px-3.5 py-3">Active / Delivered</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {customers.map((c) => {
              const counts = shipmentCountsByCustomer[c.id] ?? { active: 0, completed: 0 };
              return (
                <tr key={c.id} className="hover:bg-frost/50">
                  <td className="px-3.5 py-3">
                    <Link
                      to={`/app/customers/${c.id}`}
                      className="font-mono font-bold text-navy hover:underline"
                    >
                      {c.id}
                    </Link>
                    <strong className="block text-navy">{c.companyName}</strong>
                  </td>
                  <td className="px-3.5 py-3 text-navy-muted">
                    <div className="font-semibold text-navy">{c.contactPerson}</div>
                    <div>{c.demoContactDetails}</div>
                  </td>
                  <td className="px-3.5 py-3 text-navy">{c.category}</td>
                  <td className="px-3.5 py-3 font-semibold text-navy">{c.preferredLanguage}</td>
                  <td className="px-3.5 py-3 font-mono text-navy">
                    {counts.active} active / {counts.completed} delivered
                  </td>
                  <td className="px-3.5 py-3">
                    <StatusBadge tone={c.status === 'Active' ? 'success' : 'powder'}>
                      {c.status}
                    </StatusBadge>
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/app/customers/${c.id}`}
                        aria-label={`View profile for ${c.companyName}`}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {c.status !== 'Archived' ? (
                        <button
                          type="button"
                          onClick={() => onArchiveCustomer(c.id)}
                          aria-label={`Archive ${c.companyName}`}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-coral-deep/25 bg-coral-soft/60 text-coral-ink"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
