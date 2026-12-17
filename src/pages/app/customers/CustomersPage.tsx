import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CUSTOMER_CATEGORIES } from '@/data/customers.mock';
import { useCustomersStore } from '@/stores/customers.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { CustomerForm } from '@/components/customers/CustomerForm';
import { CustomerTable } from '@/components/customers/CustomerTable';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function CustomersPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allCustomers = useCustomersStore((s) => s.customers);
  const addCustomer = useCustomersStore((s) => s.addCustomer);
  const archiveCustomer = useCustomersStore((s) => s.archiveCustomer);
  const allShipments = useShipmentsStore((s) => s.shipments);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const countsByCustomer = useMemo(() => {
    const map: Record<string, { active: number; completed: number }> = {};
    allShipments
      .filter((s) => s.workspaceId === activeWorkspace.id)
      .forEach((s) => {
        if (!map[s.customerId]) map[s.customerId] = { active: 0, completed: 0 };
        if (s.status === 'Delivered') map[s.customerId].completed += 1;
        else if (s.status !== 'Cancelled') map[s.customerId].active += 1;
      });
    return map;
  }, [allShipments, activeWorkspace.id]);

  const wsCustomers = useMemo(
    () =>
      allCustomers.filter((c) => {
        if (c.workspaceId !== activeWorkspace.id) return false;
        if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
        if (search.trim()) {
          const hay = [c.id, c.companyName, c.contactPerson, c.category].join(' ').toLowerCase();
          if (!hay.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      }),
    [allCustomers, activeWorkspace.id, categoryFilter, search],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Account Directory`}
        title="Customers"
        description="Manage fictional enterprise customer profiles, preferred communication languages, and shipment histories. Sends zero live customer messages."
        badgeLabel="Simulated Customers"
        badgeTone="powder"
      />

      <CustomerForm onAddCustomer={(values) => addCustomer(activeWorkspace.id, values)} />

      <div className="fv-card flex flex-wrap items-center gap-3 p-4 text-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer ID, company name, or contact..."
            className="h-10 w-full rounded-xl border border-navy/15 bg-frost/70 pl-9 pr-3 text-sm text-navy"
          />
        </div>

        <label className="font-semibold text-navy">
          Category:
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-surface px-2.5 font-semibold text-navy"
          >
            <option value="All">All Categories</option>
            {CUSTOMER_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      <CustomerTable
        customers={wsCustomers}
        shipmentCountsByCustomer={countsByCustomer}
        onArchiveCustomer={archiveCustomer}
      />
    </PageContainer>
  );
}
