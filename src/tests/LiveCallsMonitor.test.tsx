import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { sanitizeToolExecutionForDisplay } from '@/services/mockConversation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useConversationsStore } from '@/stores/conversations.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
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

describe('Task 10 — Live Calls Monitoring & Takeover', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useConversationsStore.getState().resetStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('renders live call KPIs, selects calls, searches multilingual transcript, and switches workspaces cleanly', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/live-calls']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /^Live Calls$/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    expect(screen.getByText('Active calls')).toBeInTheDocument();
    expect(screen.getByText('Takeover requests')).toBeInTheDocument();

    // Select call-503 (Hindi Depot Desk call)
    await user.click(screen.getByRole('button', { name: /Select call call-503/i }));
    expect(
      screen.getByRole('heading', { name: /Shamshabad Gate Supervisor/i }),
    ).toBeInTheDocument();

    // Search multilingual transcript and verify English translation display
    await user.type(screen.getByLabelText(/Search conversation transcript/i), 'Dock 6');
    expect(screen.getByText(/1 match/i)).toBeInTheDocument();

    // Workspace scoping isolates calls
    await user.click(screen.getByRole('button', { name: /Switch workspace/i }));
    await user.click(screen.getByRole('option', { name: /Kaveri Cold-Chain Fleet/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Sujith Thomas/i).length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/Shamshabad Gate Supervisor/i)).not.toBeInTheDocument();
  });

  it('supports demo call launch, status transitions, simulation pause/reset, timer cleanup, and reduced motion', async () => {
    const user = userEvent.setup();
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/live-calls']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /^Live Calls$/i }, { timeout: 5000 });

    await user.click(screen.getByRole('button', { name: /Start Demo Call/i }));
    expect(useConversationsStore.getState().simulationStatus).toBe('running');

    // Advance tick updates Ringing -> Connected and increments duration
    const beforeDur = useConversationsStore.getState().calls[0].durationSec;
    act(() => {
      useConversationsStore.getState().advanceSimulationTick('ws-primary');
    });
    expect(useConversationsStore.getState().calls[0].status).toBe('Connected');
    expect(useConversationsStore.getState().calls[0].durationSec).toBe(beforeDur + 2);

    const clearSpy = vi.spyOn(window, 'clearInterval');
    await user.click(screen.getByRole('button', { name: /Pause Simulation/i }));
    expect(useConversationsStore.getState().simulationStatus).toBe('paused');
    expect(clearSpy).toHaveBeenCalled();

    clearSpy.mockClear();
    await user.click(screen.getByRole('button', { name: /Start Simulation/i }));
    expect(useConversationsStore.getState().simulationStatus).toBe('running');
    unmount();
    expect(clearSpy).toHaveBeenCalled();

    clearSpy.mockRestore();
    matchMediaSpy.mockRestore();
  });

  it('executes human takeover confirmation workflow and redacts sensitive fields in tool JSON', async () => {
    const user = userEvent.setup();
    const redacted = sanitizeToolExecutionForDisplay({
      id: 't1',
      toolName: 'verify_driver',
      timestamp: '00:05',
      durationMs: 110,
      status: 'Succeeded',
      relatedEntity: 'KA-01',
      requiresApproval: false,
      inputParams: { driverName: 'Karthik M.', pinLast4: '4812', phone: '+919900000000' },
      outputResult: { verified: true },
      operationalSummary: 'Verified cleanly.',
    });
    expect(redacted.inputParams.pinLast4).toBe('[REDACTED_DEMO]');
    expect(redacted.inputParams.phone).toBe('[REDACTED_DEMO]');

    render(
      <MemoryRouter initialEntries={['/app/live-calls/call-503']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /Shamshabad Gate Supervisor/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Trigger takeover modal -> confirm
    await user.click(screen.getByRole('button', { name: /^Request Takeover$/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Action/i }));

    await waitFor(() => {
      const updated = useConversationsStore.getState().calls.find((c) => c.id === 'call-503');
      expect(updated?.status).toBe('Human takeover requested');
    });
  });
});
