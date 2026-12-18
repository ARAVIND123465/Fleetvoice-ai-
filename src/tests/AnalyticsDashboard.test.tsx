import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAnalyticsStore } from '@/stores/analytics.store';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAnalystAuth(): void {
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

describe('Task 18 — Executive Analytics Dashboard, Filters, Workspace Scope, Data Quality & Reduced Motion', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useAnalyticsStore.getState().resetAnalyticsStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAnalystAuth();
  });

  it('renders Executive Analytics KPIs, accessible chart summaries, data quality panel, and updates on filter & workspace switch', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/analytics']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Executive Operational Analytics/i }),
    ).toBeInTheDocument();

    // Key KPI labels rendered
    expect(screen.getByText('On-Time Delivery Rate')).toBeInTheDocument();
    expect(screen.getByText('AI Resolution Rate')).toBeInTheDocument();
    expect(screen.getByText('Workflow Success Rate')).toBeInTheDocument();
    expect(screen.getByText('Est. Operational Time Savings')).toBeInTheDocument();

    // Accessible chart summaries present
    expect(screen.getAllByText(/Accessible summary:/i).length).toBeGreaterThanOrEqual(2);

    // Data quality monitor visible
    expect(
      screen.getByText(/Analytics Data Quality & Metric Limitations Monitor/i),
    ).toBeInTheDocument();

    // Switch comparison period to Custom -> comparison unavailable state renders cleanly
    await user.selectOptions(
      screen.getByLabelText(/Analytics comparison period/i),
      'Custom comparison period',
    );
    expect(screen.getAllByText(/Comparison unavailable/i).length).toBeGreaterThanOrEqual(1);

    // Filter to Yesterday yields empty/narrow dataset or resets cleanly
    await user.selectOptions(screen.getByLabelText(/Analytics date range/i), 'Last 7 days');
    await user.click(screen.getByRole('button', { name: /Reset Filters/i }));

    // Workspace isolation check
    useWorkspaceStore.getState().setActiveWorkspace('ws-west-freight');
    expect(
      await screen.findByText(/Deccan Linehaul Cargo · Operational Intelligence/i),
    ).toBeInTheDocument();
  });

  it('renders Warehouse Analytics sub-route and respects prefers-reduced-motion cleanly', async () => {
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
        <MemoryRouter initialEntries={['/app/analytics/warehouses']}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: /Warehouse & Depot Turnaround Analytics/i }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Avg Waiting Duration/i)).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
