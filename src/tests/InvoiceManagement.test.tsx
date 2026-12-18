import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { INITIAL_INVOICES } from '@/data/invoices.mock';
import {
  exportInvoicesToSanitizedCsv,
  recalculateInvoiceFromLineItems,
} from '@/services/invoiceCalculation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useBillingStore } from '@/stores/billing.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { PaymentScenarioKind } from '@/types/invoice.types';

function seedAuth(): void {
  useAuthStore.getState().signInSimulated({
    fullName: 'Aravindhan R.',
    workEmail: 'aravindhan@fleetvoice-demo.example',
    role: 'Organization Owner',
  });
  useOnboardingStore.getState().setCompanyProfile(
    {
      companyName: 'Southern Freight Logistics',
      workspaceName: 'South Corridor Operations',
      workspaceSlug: 'southern-freight-ops',
      industryType: 'Fleet operator',
      country: 'India',
      state: 'Tamil Nadu',
      city: 'Chennai',
      timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
      companySize: '51–200 employees',
    },
    true,
  );
  useOnboardingStore.getState().completeOnboarding();
}

describe('Task 19 — Demonstration Invoices, Formula-Safe CSV, Payment Scenarios & Masked Methods', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useBillingStore.getState().resetBillingStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('keeps invoice line-item arithmetic consistent and guards CSV export against formula injection', () => {
    const inv = INITIAL_INVOICES[0];
    const totals = recalculateInvoiceFromLineItems(inv.lineItems, inv.taxRatePctPreview);
    expect(totals.subscriptionSubtotalMinorUnits).toBe(inv.subscriptionSubtotalMinorUnits);
    expect(totals.usageChargesMinorUnits).toBe(inv.usageChargesMinorUnits);
    expect(totals.discountsMinorUnits).toBe(inv.discountsMinorUnits);
    expect(totals.subtotalMinorUnits).toBe(inv.subtotalMinorUnits);
    expect(totals.taxMinorUnits).toBe(inv.taxMinorUnits);
    expect(totals.totalMinorUnits).toBe(inv.totalMinorUnits);

    const maliciousInvoice = {
      ...inv,
      invoiceNumber: '=CMD("calc")',
      billingPeriodLabel: '+1234',
    };
    const csv = exportInvoicesToSanitizedCsv([maliciousInvoice]);
    expect(csv).toContain(`"'=CMD(""calc"")"`);
    expect(csv).toContain("'+1234");
    expect(csv).toContain('DEMONSTRATION - NOT A TAX INVOICE');
  });

  it('renders InvoiceDetailView watermark cleanly on /app/billing/invoices/INV-101 and filters table on /app/billing/invoices', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing/invoices']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Demonstration Invoice Directory/i }),
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search demonstration invoices/i);
    await user.type(searchInput, 'INV-DEMO-2026-12');
    expect(screen.getByText('INV-DEMO-2026-12')).toBeInTheDocument();

    // Open INV-101 detail page
    await user.click(screen.getByRole('link', { name: /INV-DEMO-2026-12/i }));
    expect(await screen.findByText(/DEMONSTRATION — NOT A TAX INVOICE/i)).toBeInTheDocument();
  });

  it('simulates all 7 payment scenarios cleanly and synchronizes invoice statuses', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing/transactions']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Payment Transactions & Failure Scenarios/i }),
    ).toBeInTheDocument();

    const scenarios: PaymentScenarioKind[] = [
      'Failed payment',
      'Payment pending',
      'Payment retry',
      'Expired payment method',
      'Cancelled checkout',
      'Successful payment',
      'Refund preview',
    ];

    const scenarioSelect = screen.getByLabelText(/Select payment scenario/i);
    const runBtn = screen.getByRole('button', { name: /Simulate Payment Scenario/i });

    for (const sc of scenarios) {
      await user.selectOptions(scenarioSelect, sc);
      await user.click(runBtn);
      expect(await screen.findByText(new RegExp(`Simulated "${sc}"`, 'i'))).toBeInTheDocument();
    }

    const invAfterRefund = useBillingStore.getState().invoices.find((i) => i.id === 'INV-101');
    expect(invAfterRefund?.status).toBe('Refunded');
  });

  it('rejects real PAN card numbers and real UPI handles while accepting masked demonstration methods', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing/payment-methods']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Payment Method Configuration Preview/i }),
    ).toBeInTheDocument();

    const labelInput = screen.getByLabelText(/Display Label \(Fictional\)/i);
    const maskedInput = screen.getByLabelText(/Masked payment identifier/i);

    await user.type(labelInput, 'Demo Corporate Card');
    await user.clear(maskedInput);
    await user.type(maskedInput, '4111 1111 1111 1111');
    await user.click(screen.getByRole('button', { name: /Save Demonstration Method/i }));

    expect(
      await screen.findByText(/Do NOT enter full card numbers or real UPI handles/i),
    ).toBeInTheDocument();

    // Retry with safe masked label
    await user.clear(maskedInput);
    await user.type(maskedInput, 'Demo Visa •••• 0042');
    await user.click(screen.getByRole('button', { name: /Save Demonstration Method/i }));

    expect(
      await screen.findByText(/Added masked preview payment method "Demo Corporate Card"/i),
    ).toBeInTheDocument();
  });
});
