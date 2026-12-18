import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useDashboardStore } from '@/stores/dashboard.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAuth(role: 'Organization Owner' | 'Viewer' = 'Organization Owner'): void {
  useAuthStore.getState().signInSimulated({
    fullName: 'Aravindhan R.',
    workEmail: 'aravindhan@fleetvoice-demo.example',
    role,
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

describe('Task 14 — Centralized Human Approval Center & Role Authorization', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useDashboardStore.getState().resetSimulation();
    useIncidentsStore.getState().resetIncidentsStore();
    useApprovalsStore.getState().resetApprovalsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
  });

  it('prevents unauthorized Viewer / Dispatcher roles from approving restricted requests', async () => {
    seedAuth('Viewer');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/approvals/APR-301']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Access restricted for Approval Review/i, {}, { timeout: 6000 }),
    ).toBeInTheDocument();
    unmount();

    // Dispatcher role accessing APR-302 (which requires Fleet/Operations Manager+) sees role restriction
    useAuthStore.getState().setSimulatedRole('Dispatcher');
    render(
      <MemoryRouter initialEntries={['/app/approvals/APR-302']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Demonstration Role Restriction:/i, {}, { timeout: 6000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Approve Action/i })).toBeDisabled();
  });

  it('requires reason for rejection and keeps Approval separate from simulated execution record', async () => {
    const user = userEvent.setup();
    seedAuth('Organization Owner');

    render(
      <MemoryRouter initialEntries={['/app/approvals/APR-301']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Replacement vehicle assignment/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    // Rejecting APR-303 on queue without reason should block
    await user.click(screen.getByRole('button', { name: /Reject Request/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Rejected/i }));
    expect(
      await within(dialog).findByText(/Provide a written explanation \(min 5 characters\)/i),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Cancel/i }));

    // Approve APR-301 -> Execution stays "Not started" until separately executed
    await user.click(screen.getByRole('button', { name: /Approve Action/i }));
    const approveDialog = await screen.findByRole('dialog');
    await user.click(within(approveDialog).getByRole('button', { name: /Confirm Approved/i }));

    const updatedApr = useApprovalsStore.getState().requests.find((r) => r.id === 'APR-301');
    expect(updatedApr?.status).toBe('Approved');
    expect(updatedApr?.executionRecord.status).toBe('Not started');

    // Now simulate failed execution and confirm failure recorded cleanly
    await user.click(screen.getByRole('button', { name: /Simulate Execution Failure/i }));
    expect(
      useApprovalsStore.getState().requests.find((r) => r.id === 'APR-301')?.executionRecord.status,
    ).toBe('Failed (Simulated)');
  });
});
