import { useMemo } from 'react';
import { ArrowLeft, PhoneCall } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useConversationsStore } from '@/stores/conversations.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ShipmentStatusBadge } from '@/components/shipments/management/ShipmentStatusBadge';

export default function CustomerDetailPage(): JSX.Element {
  const { customerId } = useParams<{ customerId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  const customer = useCustomersStore((s) =>
    s.customers.find((c) => c.id === customerId && c.workspaceId === activeWorkspace.id),
  );
  const allShipments = useShipmentsStore((s) => s.shipments);
  const calls = useConversationsStore((s) => s.calls);

  const customerShipments = useMemo(
    () => allShipments.filter((s) => s.customerId === customer?.id),
    [allShipments, customer?.id],
  );

  const customerCalls = useMemo(() => {
    const shipmentIds = new Set(customerShipments.map((s) => s.id));
    return calls.filter(
      (c) =>
        c.workspaceId === activeWorkspace.id &&
        (shipmentIds.has(c.relatedShipmentId) ||
          c.callerName
            .toLowerCase()
            .includes((customer?.companyName.split(' ')[0] ?? '').toLowerCase())),
    );
  }, [calls, activeWorkspace.id, customerShipments, customer?.companyName]);

  if (!customer) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated customer not found"
          description="The requested customer ID does not exist in the active workspace."
          action={
            <Link to="/app/customers" className="btn-primary text-xs">
              Back to Customers
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`Customer Account · ${customer.id}`}
        title={customer.companyName}
        description={`${customer.category} · Preferred Voice Language: ${customer.preferredLanguage} · ${customer.billingAddressPlaceholder}`}
        badgeLabel={customer.status}
        badgeTone="success"
        actions={
          <Link
            to="/app/customers"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Customers
          </Link>
        }
      />

      <div className="fv-card grid grid-cols-1 gap-4 p-5 text-xs sm:grid-cols-3">
        <div>
          <span className="text-navy-muted">Demo Contact Person</span>
          <strong className="mt-1 block text-sm text-navy">{customer.contactPerson}</strong>
        </div>
        <div>
          <span className="text-navy-muted">Demo Contact Channel</span>
          <strong className="mt-1 block text-navy">{customer.demoContactDetails}</strong>
        </div>
        <div>
          <span className="text-navy-muted">Notification Preferences</span>
          <strong className="mt-1 block text-navy">
            {customer.notificationPreferences.join(' · ')}
          </strong>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-navy">Shipment History</h2>
        {customerShipments.length === 0 ? (
          <EmptyState
            title="No shipments for this customer"
            description="Orders placed for this account appear here."
          />
        ) : (
          <div className="fv-card overflow-hidden">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
                  <th className="px-4 py-3">Shipment</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Current ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {customerShipments.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono font-bold text-navy">
                      <Link to={`/app/shipments/${s.id}`} className="hover:underline">
                        {s.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-navy-muted">
                      {s.origin} → {s.destination}
                    </td>
                    <td className="px-4 py-3">
                      <ShipmentStatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-navy">{s.eta.currentEstimatedEta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-navy">
          Related Voice Conversations
        </h2>
        {customerCalls.length === 0 ? (
          <EmptyState
            title="No voice calls linked yet"
            description="Simulated ETA or delivery calls for this customer appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {customerCalls.map((call) => (
              <div
                key={call.id}
                className="fv-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="h-4 w-4 text-navy" aria-hidden="true" />
                  <div>
                    <strong className="text-navy">
                      {call.id} · {call.callerName} ({call.language})
                    </strong>
                    <p className="text-navy-muted">{call.summary.mainIssue}</p>
                  </div>
                </div>
                <Link to={`/app/conversations/${call.id}`} className="btn-primary text-xs">
                  View Transcript
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
