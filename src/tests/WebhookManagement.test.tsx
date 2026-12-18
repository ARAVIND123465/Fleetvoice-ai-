import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWebhooksStore } from '@/stores/webhooks.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAdminAuth(): void {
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

describe('Task 17 — Simulated Webhook Configurations, Replay & Idempotency Prevention', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useWebhooksStore.getState().resetWebhooksStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAdminAuth();
  });

  it('creates a webhook preview configuration, blocks duplicate event IDs, and replays failed webhook fixtures', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/webhooks']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Webhooks & Event Inspector/i }),
    ).toBeInTheDocument();

    // Create new webhook endpoint preview
    await user.type(
      screen.getByPlaceholderText(/Salem Breakdown Event Hook/i),
      'Hosur Cold-Chain Alert Hook',
    );
    await user.click(screen.getByRole('button', { name: /Add Webhook Configuration/i }));
    expect(
      await screen.findByRole('link', { name: /Hosur Cold-Chain Alert Hook/i }),
    ).toBeInTheDocument();

    // Trigger duplicate event ID EVT-WHK-701
    await user.click(screen.getByRole('button', { name: /Trigger Event ID/i }));
    expect(
      await screen.findByText(
        /Duplicate event ID "EVT-WHK-701" blocked cleanly via idempotency check/i,
      ),
    ).toBeInTheDocument();

    // Inspect and replay failed event EVT-WHK-702
    await user.click(screen.getByRole('button', { name: /EVT-WHK-702/i }));
    await user.click(screen.getByRole('button', { name: /Replay Event/i }));
    expect(screen.getAllByText(/Processed \(Sim\)/i).length).toBeGreaterThanOrEqual(2);
  });

  it('renders masked headers and verification status on individual webhook detail route', async () => {
    render(
      <MemoryRouter initialEntries={['/app/integrations/webhooks/WHK-101']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /NH-44 Breakdown Telematics Ingress/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/HMAC-SHA256 Preview \(Backend Managed\)/i)).toBeInTheDocument();
  });
});
