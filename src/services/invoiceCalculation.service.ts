import type { Invoice, InvoiceLineItem } from '@/types/invoice.types';

export function recalculateInvoiceFromLineItems(
  lineItems: ReadonlyArray<InvoiceLineItem>,
  taxRatePctPreview: number,
): {
  subscriptionSubtotalMinorUnits: number;
  usageChargesMinorUnits: number;
  discountsMinorUnits: number;
  subtotalMinorUnits: number;
  taxMinorUnits: number;
  totalMinorUnits: number;
} {
  let subscriptionSubtotalMinorUnits = 0;
  let usageChargesMinorUnits = 0;
  let discountsMinorUnits = 0;

  for (const line of lineItems) {
    const roundedAmt = Math.round(line.amountMinorUnits);
    if (line.category === 'Subscription') {
      subscriptionSubtotalMinorUnits += roundedAmt;
    } else if (line.category === 'Discount') {
      discountsMinorUnits += Math.abs(roundedAmt);
    } else {
      usageChargesMinorUnits += roundedAmt;
    }
  }

  const subtotalMinorUnits = Math.max(
    0,
    subscriptionSubtotalMinorUnits + usageChargesMinorUnits - discountsMinorUnits,
  );
  const taxMinorUnits = Math.round((subtotalMinorUnits * Math.max(0, taxRatePctPreview)) / 100);
  const totalMinorUnits = subtotalMinorUnits + taxMinorUnits;

  return {
    subscriptionSubtotalMinorUnits,
    usageChargesMinorUnits,
    discountsMinorUnits,
    subtotalMinorUnits,
    taxMinorUnits,
    totalMinorUnits,
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportInvoicesToSanitizedCsv(invoices: ReadonlyArray<Invoice>): string {
  const headers = [
    'Invoice Number',
    'Notice',
    'Billing Period',
    'Issue Date',
    'Due Date',
    'Currency',
    'Subtotal (Major)',
    'Tax Preview (Major)',
    'Total (Major)',
    'Status',
  ];

  const rows = invoices.map((inv) =>
    [
      inv.invoiceNumber,
      'DEMONSTRATION - NOT A TAX INVOICE',
      inv.billingPeriodLabel,
      inv.issueDateIso,
      inv.dueDateIso,
      inv.currency,
      (inv.subtotalMinorUnits / 100).toFixed(2),
      (inv.taxMinorUnits / 100).toFixed(2),
      (inv.totalMinorUnits / 100).toFixed(2),
      inv.status,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}
