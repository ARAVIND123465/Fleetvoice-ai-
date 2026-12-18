import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { RevenueMarginPanel } from '@/components/superadmin/RevenueMarginPanel';

export default function PlatformBillingPage(): JSX.Element {
  const invoices = useSuperAdminStore((s) => s.invoices);

  return (
    <PlatformGuard permission="platform.billing.view" areaName="Platform Billing & Invoices">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Platform Billing & Finance"
          title="Platform Revenue, Direct Costs & Invoices"
          description="Review simulated recurring billing totals, direct AI/telephony cost estimates, contribution margin formulas, and invoice status across organizations."
          badgeLabel="Simulated Accounting Preview"
          badgeTone="coral"
        />

        <RevenueMarginPanel />

        <section className="fv-card overflow-x-auto p-0">
          <div className="border-b border-navy/10 px-4 py-3 font-display text-base font-semibold text-navy">
            Cross-Tenant Invoice Ledger (Simulated)
          </div>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
                <th className="px-4 py-3 font-semibold">Invoice ID</th>
                <th className="px-4 py-3 font-semibold">Organization</th>
                <th className="px-4 py-3 font-semibold">Period</th>
                <th className="px-4 py-3 font-semibold">Amount (Sim USD)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3 font-mono font-bold text-coral-deep">{inv.id}</td>
                  <td className="px-4 py-3 font-semibold text-navy">{inv.organizationName}</td>
                  <td className="px-4 py-3 text-navy-muted">{inv.periodLabel}</td>
                  <td className="px-4 py-3 font-mono text-navy">
                    ${inv.amountUsd.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={inv.status === 'Paid' ? 'success' : 'coral'}>
                      {inv.status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </PlatformGuard>
  );
}
