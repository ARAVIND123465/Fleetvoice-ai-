import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { exportIncidentsToCsv, validateIncidentTransition } from '@/services/mockIncident.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDashboardStore } from '@/stores/dashboard.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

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

describe('Task 14 — Incident Command Center, Creation, Duplicate Guard & Lifecycle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useDashboardStore.getState().resetSimulation();
    useFleetStore.getState().resetFleetStore();
    useDriversStore.getState().resetDriversStore();
    useCustomersStore.getState().resetCustomersStore();
    useShipmentsStore.getState().resetShipmentsStore();
    useIncidentsStore.getState().resetIncidentsStore();
    useApprovalsStore.getState().resetApprovalsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('renders Command Center KPIs, Table/Kanban views, filters, CSV formula protection, and workspace scoping', async () => {
    const user = userEvent.setup();

    const csvOut = exportIncidentsToCsv([
      {
        ...useIncidentsStore.getState().incidents[0],
        title: '=SUM(A1:A2)',
      },
    ]);
    expect(csvOut).toContain("'=SUM(A1:A2)");

    render(
      <MemoryRouter initialEntries={['/app/incidents']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Incident & Exception Command Center/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/INC-904/i).length).toBeGreaterThan(0);

    // Filter by Critical severity
    await user.selectOptions(screen.getByLabelText(/Filter incidents by severity/i), 'Critical');
    expect(screen.getByText(/Showing 1 of/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Reset$/i }));
    await user.click(screen.getByRole('button', { name: /Kanban Board/i }));
    expect(
      screen.getByRole('region', { name: /Incident lifecycle Kanban board/i }),
    ).toBeInTheDocument();

    // Switch workspace -> ws-coldchain shows INC-812 instead of INC-904
    useWorkspaceStore.getState().setActiveWorkspace('ws-coldchain');
    await waitFor(() => {
      expect(screen.getAllByText(/INC-812/i).length).toBeGreaterThan(0);
      expect(screen.queryByText(/INC-904/i)).not.toBeInTheDocument();
    });
  });

  it('detects duplicate active incidents during creation and saves new incident records cleanly', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/incidents/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Report Operational Incident/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    // Linking SHP-4812 raises duplicate review warning matching INC-904
    await user.selectOptions(screen.getByLabelText(/Related Shipment/i), 'SHP-4812');
    expect(
      await screen.findByText(/Potential Duplicate Active Incident Detected/i),
    ).toBeInTheDocument();

    // Fill clean unlinked new incident
    await user.selectOptions(screen.getByLabelText(/Related Shipment/i), '');
    await user.type(
      screen.getByLabelText(/Incident Title/i),
      'Unexpected Weighbridge Gate Delay at Attibele',
    );
    await user.type(
      screen.getByLabelText(/Operational Description/i),
      'Outbound linehaul delayed 25 mins at border weighbridge gate inspection.',
    );
    await user.type(screen.getByLabelText(/Reported Location/i), 'Attibele Toll Gate');
    await user.type(screen.getByLabelText(/Operational Impact/i), 'Moderate 25m transit variance.');

    await user.click(screen.getByRole('button', { name: /Submit Simulated Incident/i }));

    expect(
      await screen.findByRole(
        'heading',
        { name: /Unexpected Weighbridge Gate Delay at Attibele/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
  });

  it('enforces lifecycle transition rules, blocks premature closure, supports root cause review & reopening with explanation', async () => {
    const user = userEvent.setup();

    // Service-level invariant checks
    expect(
      validateIncidentTransition({
        from: 'Acknowledged',
        to: 'Resolved',
        triggeredSolelyByAiRecommendation: true,
        resolutionNote: 'AI suggested fix',
      }).allowed,
    ).toBe(false);

    expect(
      validateIncidentTransition({
        from: 'Acknowledged',
        to: 'Closed',
        resolutionNote: 'Fix done',
      }).allowed,
    ).toBe(false);

    expect(
      validateIncidentTransition({
        from: 'Closed',
        to: 'Reopened',
        reasonText: '',
      }).allowed,
    ).toBe(false);

    render(
      <MemoryRouter initialEntries={['/app/incidents/INC-888']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Outer Carton Crush Noted/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    // Reopen closed INC-888 via Resolution Summary tab with explanation
    await user.click(screen.getByRole('tab', { name: /Resolution Summary/i }));
    await user.type(
      screen.getByLabelText(/Reason to reopen closed incident/i),
      'Follow-up receiver carton count audit mismatch.',
    );
    await user.click(screen.getByRole('button', { name: /Reopen Incident/i }));
    expect(await screen.findByText(/Incident transitioned to Reopened/i)).toBeInTheDocument();
    expect(useIncidentsStore.getState().incidents.find((i) => i.id === 'INC-888')?.status).toBe(
      'Reopened',
    );
  });
});
