import { useMemo, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMinorCurrency } from '@/services/billingCalculation.service';
import { exportInvoicesToSanitizedCsv } from '@/services/invoiceCalculation.service';
import type { Invoice, InvoiceStatus } from '@/types/invoice.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function InvoiceTable({ invoices }: { invoices: ReadonlyArray<Invoice> }): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...invoices]
      .filter((inv) => {
        if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
        if (!q) return true;
        return (
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.billingPeriodLabel.toLowerCase().includes(q) ||
          inv.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.issueDateIso.localeCompare(a.issueDateIso)
          : a.issueDateIso.localeCompare(b.issueDateIso),
      );
  }, [invoices, search, statusFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExport = () => {
    const csv = exportInvoicesToSanitizedCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fleetvoice-demo-invoices.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            type="search"
            aria-label="Search demonstration invoices"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search invoice #, billing period, status..."
            className="min-w-[200px] flex-1 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          <select
            aria-label="Filter invoices by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | InvoiceStatus);
              setPage(1);
            }}
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            {(['Draft', 'Open', 'Paid', 'Past due', 'Void', 'Refunded'] as const).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort invoices by date"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="newest">Newest Issue First</option>
            <option value="oldest">Oldest Issue First</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Sanitized CSV
        </button>
      </div>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Invoice # (Demo)</th>
                <th className="px-4 py-3 font-semibold">Period &amp; Dates</th>
                <th className="px-4 py-3 font-semibold">Subscription</th>
                <th className="px-4 py-3 font-semibold">Usage</th>
                <th className="px-4 py-3 font-semibold">Tax Preview</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {visible.map((inv) => (
                <tr key={inv.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/billing/invoices/${inv.id}`}
                      className="font-mono font-bold text-navy hover:text-coral-deep"
                    >
                      {inv.invoiceNumber}
                    </Link>
                    <span className="block text-[10px] text-navy-muted">DEMONSTRATION RECORD</span>
                  </td>
                  <td className="px-4 py-3 text-navy-muted">
                    <strong className="block text-navy">{inv.billingPeriodLabel}</strong>
                    Issue: {inv.issueDateIso} · Due: {inv.dueDateIso}
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {formatMinorCurrency(inv.subscriptionSubtotalMinorUnits, inv.currency)}
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">
                    {formatMinorCurrency(inv.usageChargesMinorUnits, inv.currency)}
                  </td>
                  <td className="px-4 py-3 font-mono text-navy-muted">
                    {formatMinorCurrency(inv.taxMinorUnits, inv.currency)}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-navy">
                    {formatMinorCurrency(inv.totalMinorUnits, inv.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        inv.status === 'Paid'
                          ? 'success'
                          : inv.status === 'Past due'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {inv.status}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/app/billing/invoices/${inv.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 font-semibold text-frost hover:bg-navy-mid"
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-navy/10 px-4 py-2.5 text-[11px] text-navy-muted">
          <span>
            Page {safePage} of {totalPages} ({filtered.length} invoices)
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-navy/15 px-2.5 py-1 font-semibold text-navy disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-navy/15 px-2.5 py-1 font-semibold text-navy disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
