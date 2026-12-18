import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useMcpStore } from '@/stores/mcp.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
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

describe('Task 17 — Integration Marketplace, Setup Wizard, Lifecycle & Workspace Isolation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useIntegrationsStore.getState().resetIntegrationsStore();
    useMcpStore.getState().resetMcpStore();
    useWebhooksStore.getState().resetWebhooksStore();
    useVoiceAgentsStore.getState().resetStudio();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAdminAuth();
  });

  it('filters marketplace connectors by search, category, connected status, and toggles grid/table views', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/marketplace']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Enterprise Integration Marketplace/i }),
    ).toBeInTheDocument();

    // Notice banner confirms no fake partnerships
    expect(
      screen.getByText(/FleetVoice AI does not claim official provider partnerships/i),
    ).toBeInTheDocument();

    // Search filter
    const searchInput = screen.getByLabelText(/Search integrations marketplace/i);
    await user.type(searchInput, 'SAP');
    expect(screen.getAllByRole('link', { name: /SAP Logistics ERP/i }).length).toBeGreaterThan(0);

    await user.clear(searchInput);

    // Category filter
    await user.selectOptions(
      screen.getByLabelText(/Filter integrations by category/i),
      'MCP Servers',
    );
    expect(screen.getByRole('link', { name: /Model Context Protocol/i })).toBeInTheDocument();

    // Reset category and toggle connected-only
    await user.selectOptions(screen.getByLabelText(/Filter integrations by category/i), 'All');
    await user.click(screen.getByRole('checkbox', { name: /Show Connected Only/i }));
    expect(
      screen.getAllByRole('link', { name: /Transportation Management System API/i }).length,
    ).toBeGreaterThan(0);

    // Toggle table view
    await user.click(screen.getByRole('button', { name: /Table view/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('completes the 8-step setup wizard from catalog detail and creates a workspace connection', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/catalog/int-sap']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /SAP Logistics ERP/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Launch Setup Wizard/i }));

    // Advance Steps 1 -> 7
    for (let i = 0; i < 6; i += 1) {
      await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    }

    // Step 7: Simulated Connection Test
    await user.click(screen.getByRole('button', { name: /Run Simulated Test/i }));
    expect(await screen.findByText(/Simulated connection verified for/i)).toBeInTheDocument();

    // Advance to Step 8 Review and save
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    await user.click(screen.getByRole('button', { name: /Save Simulated Connection/i }));

    expect(
      await screen.findByRole('heading', { name: /SAP Logistics ERP Connection/i }),
    ).toBeInTheDocument();
  });

  it('tests connection health, pauses/resumes, warns about dependents before disconnecting, and isolates by workspace', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/connected']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Connected Applications/i }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /South Corridor Primary TMS Bridge/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /West Hub Consignee CRM/i })).not.toBeInTheDocument();

    // Test health check
    await user.click(
      screen.getByRole('button', { name: /Test connection South Corridor Primary TMS Bridge/i }),
    );
    expect(
      await screen.findByText(/Tested South Corridor Primary TMS Bridge/i),
    ).toBeInTheDocument();

    // Pause & resume
    await user.click(
      screen.getByRole('button', { name: /^Pause South Corridor Primary TMS Bridge$/i }),
    );
    expect(await screen.findByText(/Paused connection CONN-101/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /^Resume South Corridor Primary TMS Bridge$/i }),
    );
    expect(await screen.findByText(/Resumed simulated connection CONN-101/i)).toBeInTheDocument();

    // Dependency warning modal on disconnect
    await user.click(
      screen.getByRole('button', { name: /^Disconnect South Corridor Primary TMS Bridge$/i }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(
        /Dependency Warning: This connection is referenced by 1 workflow\(s\) and 2 voice agent\(s\)/i,
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Confirm Disconnect/i }));
    expect(
      await screen.findByText(/Disconnected South Corridor Primary TMS Bridge/i),
    ).toBeInTheDocument();

    // Workspace switch reveals West Hub connector only
    useWorkspaceStore.getState().setActiveWorkspace('ws-west-freight');
    expect(
      await screen.findByRole('link', { name: /^West Hub Consignee CRM$/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /NH-44 Telematics/i })).not.toBeInTheDocument();
  });

  it('renders Integration Analytics smoothly when prefers-reduced-motion is enabled', async () => {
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
        <MemoryRouter initialEntries={['/app/integrations/analytics']}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: /Integration & MCP Analytics/i }),
      ).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
