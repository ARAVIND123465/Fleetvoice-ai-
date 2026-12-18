import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useBillingStore } from '@/stores/billing.store';
import { useNotificationsStore } from '@/stores/notifications.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useSubscriptionStore } from '@/stores/subscription.store';
import { useUsageStore } from '@/stores/usage.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedBillingAuth(): void {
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

describe('Task 19 — Billing Overview Dashboard, Workspace Isolation, Notifications & Charts', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useSubscriptionStore.getState().resetSubscriptionStore();
    useUsageStore.getState().resetUsageStore();
    useBillingStore.getState().resetBillingStore();
    useNotificationsStore.getState().resetNotifications();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedBillingAuth();
  });

  it('renders Subscription & Billing dashboard metrics, notifications, analytics, and scopes strictly by workspace', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Subscription, Billing & Usage Management/i }),
    ).toBeInTheDocument();

    // Subscription identity & Custom tier presentation
    expect(screen.getByText(/SUB-901 · Simulated Workspace Subscription/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Professional \(Custom\)/i })).toBeInTheDocument();
    expect(screen.getAllByText('Custom').length).toBeGreaterThanOrEqual(1);

    // Metered usage KPI cards visible
    expect(screen.getByText('Monthly Voice Call Minutes')).toBeInTheDocument();
    expect(screen.getByText('Monthly Workflow Executions')).toBeInTheDocument();

    // Outstanding demonstration invoice card
    expect(screen.getAllByText(/INV-DEMO-2026-12/i).length).toBeGreaterThanOrEqual(1);

    // In-app billing notification panel marks notification read cleanly
    expect(screen.getByText(/In-App Billing Notifications/i)).toBeInTheDocument();
    const markReadBtns = screen.getAllByRole('button', { name: /^Mark Read$/i });
    expect(markReadBtns.length).toBeGreaterThanOrEqual(1);
    await user.click(markReadBtns[0]);
    expect(screen.getAllByText(/^Read$/i).length).toBeGreaterThanOrEqual(1);

    // Lazy-loaded Recharts analytics panel renders & supports resource filter
    const filterSelect = await screen.findByLabelText(/Filter billing charts by resource/i);
    await user.selectOptions(filterSelect, 'voice_call_minutes');
    expect(screen.getByText(/Service Consumption Breakdown/i)).toBeInTheDocument();

    // Switch workspace -> tenant isolation check (ws-west-freight uses SUB-902 Enterprise USD)
    useWorkspaceStore.getState().setActiveWorkspace('ws-west-freight');
    expect(
      await screen.findByText(/SUB-902 · Simulated Workspace Subscription/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Enterprise \(Custom\)/i })).toBeInTheDocument();
    expect(screen.queryByText(/INV-DEMO-2026-12/i)).not.toBeInTheDocument();
  });

  it('respects prefers-reduced-motion cleanly on Billing Usage analytics', async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      render(
        <MemoryRouter initialEntries={['/app/billing/usage']}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: /Usage & Allowance Management/i }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Metered Allowances & Resource Counts/i)).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('updates Cost Estimator projections live and navigates Usage period & Voice breakdown cleanly', async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/billing/estimator']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Billing & Infrastructure Cost Estimator/i }),
    ).toBeInTheDocument();

    const callsInput = screen.getByLabelText(/Estimator calls per day/i);
    await user.clear(callsInput);
    await user.type(callsInput, '200');
    expect(useBillingStore.getState().costConfig.callsPerDay).toBe(200);
    expect(
      screen.getByText(/Operational Savings Comparison \(Shared Task 18 Model\)/i),
    ).toBeInTheDocument();

    unmount();

    render(
      <MemoryRouter initialEntries={['/app/billing/usage']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Usage & Allowance Management/i }),
    ).toBeInTheDocument();

    const periodSelect = screen.getByLabelText(/Select usage billing period/i);
    await user.selectOptions(periodSelect, 'BP-2026-11');
    expect(useUsageStore.getState().selectedBillingPeriodId).toBe('BP-2026-11');

    await user.click(screen.getByRole('link', { name: /Voice Usage Breakdown/i }));
    expect(
      await screen.findByRole('heading', { name: /Voice AI Usage Analytics/i }),
    ).toBeInTheDocument();
  });
});
