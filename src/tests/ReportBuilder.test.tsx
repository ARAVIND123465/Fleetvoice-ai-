import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { exportAnalyticsReportToCsv } from '@/services/reportExport.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useReportsStore } from '@/stores/reports.store';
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

describe('Task 18 — Operational Report Builder, Directory Lifecycle & Sanitized CSV Export', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useReportsStore.getState().resetReportsStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAnalystAuth();
  });

  it('validates Report Builder config, saves a new report preview, and renders detail & print layout', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/analytics/reports']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Operational Report Builder & Saved Reports/i }),
    ).toBeInTheDocument();

    // Validation catches missing title
    await user.click(screen.getByRole('button', { name: /Save Report Configuration/i }));
    expect(await screen.findByText(/Enter a report title/i)).toBeInTheDocument();

    // Enter title & preview metrics inline before saving
    await user.type(
      screen.getByPlaceholderText(/Q4 Tamil Nadu SLA Review/i),
      'Salem Corridor Exception Digest',
    );
    await user.click(screen.getByRole('button', { name: /Preview Selected Metrics/i }));
    expect(await screen.findByText(/Live Metric Preview/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Save Report Configuration/i }));
    expect(
      await screen.findByRole('heading', { name: /Salem Corridor Exception Digest/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print Layout/i })).toBeInTheDocument();
  });

  it('protects exported report CSV cells from spreadsheet formula injection', () => {
    const csv = exportAnalyticsReportToCsv({
      report: {
        id: '=RPT-INJ',
        workspaceId: 'ws-primary',
        name: '+CMD|calc',
        category: 'Custom Report',
        dateRangeSummary: '@Last7d',
        createdBy: 'Tester',
        createdAt: 'Today',
        lastModifiedAt: 'Now',
        status: 'Draft',
        config: {
          title: '+CMD|calc',
          category: 'Custom Report',
          datePreset: 'Last 7 days',
          comparisonPreset: 'Previous period',
          regionFilter: 'All Regions',
          selectedMetricIds: ['m1'],
          selectedChartIds: ['c1'],
          demonstrationNotes: '',
        },
      },
      metrics: [
        {
          id: 'm1',
          label: '-FormulaLabel',
          value: 42,
          displayValue: '42',
          unit: '%',
          definition: 'Test',
          denominatorDetail: '=1+1',
          dataAvailability: 'Available',
          excludedRecordCount: 0,
          comparison: {
            previousValue: 40,
            percentageChange: 5,
            trend: 'up',
            comparisonLabel: 'Previous',
            comparisonAvailable: true,
          },
        },
      ],
    });

    expect(csv).toContain("'=RPT-INJ");
    expect(csv).toContain("'+CMD|calc");
    expect(csv).toContain("'-FormulaLabel");
    expect(csv).toContain("'=1+1");
  });
});
