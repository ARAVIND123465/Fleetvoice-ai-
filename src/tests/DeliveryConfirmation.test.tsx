import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useAuthStore } from '@/stores/auth.store';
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

describe('Task 12 — Delivery Confirmation & POD Discrepancy Guard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useShipmentsStore.getState().resetShipmentsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('prevents delivery confirmation with unresolved discrepancy until operator reviews and confirms', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/shipments/SHP-4824/delivery']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /POD for SHP-4824/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    // SHP-4824 has 36 packages; set Delivered = 34 & Missing = 2 -> blocks submit without checkbox
    const deliveredInput = screen.getByLabelText(/Delivered Packages \*/i);
    const missingInput = screen.getByLabelText(/Missing Packages \*/i);
    await user.clear(deliveredInput);
    await user.type(deliveredInput, '34');
    await user.clear(missingInput);
    await user.type(missingInput, '2');

    expect(
      screen.getByText(/Unresolved package discrepancy or condition variance detected/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Record Delivery Confirmation/i })).toBeDisabled();

    // Operator confirms discrepancy review checkbox -> button enables and completes POD!
    await user.click(screen.getByLabelText(/Operator discrepancy review confirmed/i));
    await user.click(screen.getByRole('button', { name: /Record Delivery Confirmation/i }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Simulated POD/i }));

    expect(
      await screen.findByText(/Simulated Proof of Delivery recorded cleanly/i),
    ).toBeInTheDocument();
    expect(useShipmentsStore.getState().shipments.find((s) => s.id === 'SHP-4824')?.status).toBe(
      'Delivered',
    );
  });
});
