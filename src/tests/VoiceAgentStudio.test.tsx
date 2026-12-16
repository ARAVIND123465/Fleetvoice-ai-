import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedStudioAuth(): void {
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

describe('Task 09 — Enterprise Voice Agent Studio', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useVoiceAgentsStore.getState().resetStudio();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedStudioAuth();
  });

  it('lists workspace-scoped agents, filters by search/status/language, toggles views, and duplicates agents', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/voice-agents']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Voice Agent Studio/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    expect(screen.getByText('FleetVoice Breakdown Agent')).toBeInTheDocument();

    // Filter by Draft status
    await user.selectOptions(screen.getByLabelText(/Filter agents by status/i), 'Draft');
    expect(screen.getByText('FleetVoice Depot Desk')).toBeInTheDocument();
    expect(screen.queryByText('FleetVoice Breakdown Agent')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter agents by status/i), 'All');
    await user.type(screen.getByRole('searchbox', { name: /Search voice agents/i }), 'Breakdown');
    expect(screen.getByText('FleetVoice Breakdown Agent')).toBeInTheDocument();

    // Toggle table view
    await user.click(screen.getByRole('button', { name: /Table view/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Grid view/i }));
    await user.clear(screen.getByRole('searchbox', { name: /Search voice agents/i }));

    // Duplicate agent
    await user.click(screen.getByRole('button', { name: /Duplicate FleetVoice Breakdown Agent/i }));
    expect(screen.getByText('FleetVoice Breakdown Agent (Copy)')).toBeInTheDocument();

    // Switch workspace isolates agent roster
    await user.click(screen.getByRole('button', { name: /Switch workspace/i }));
    await user.click(screen.getByRole('option', { name: /Kaveri Cold-Chain Fleet/i }));
    await waitFor(() => {
      expect(screen.getByText('Cold-Chain Reefer Escalation Agent')).toBeInTheDocument();
    });
    expect(screen.queryByText('FleetVoice Breakdown Agent')).not.toBeInTheDocument();
  });

  it('previews immutable template library and guides multi-step agent creation with validation', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/voice-agents/templates']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Voice Agent Template Library/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Preview template modal
    const previewBtns = screen.getAllByRole('button', { name: /^Preview$/i });
    await user.click(previewBtns[1]);
    const modal = await screen.findByRole('dialog');
    expect(within(modal).getByText(/Example Simulated Conversation/i)).toBeInTheDocument();
    await user.click(within(modal).getByRole('button', { name: /Create Agent from Template/i }));

    // Now on guided wizard (/app/voice-agents/create?template=...)
    expect(
      await screen.findByRole('heading', { name: /Create Voice Agent/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/Agent Name \*/i);
    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.type(nameInput, 'Salem Corridor Escalation Bot');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 2: Voice and language
    expect(await screen.findByText(/Supported Languages/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 3: Instructions -> jump to Review and create
    expect(await screen.findByLabelText(/System Instructions Configuration/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /7\./i }));
    await user.click(screen.getByRole('button', { name: /Create & Open Editor/i }));

    expect(
      await screen.findByRole(
        'heading',
        { name: /Salem Corridor Escalation Bot/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
  });

  it('validates configuration, saves draft, configures languages/tools/safety, and blocks invalid publishing', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/voice-agents/agt-depot-03']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /FleetVoice Depot Desk/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    // Language tab
    await user.click(screen.getByRole('tab', { name: /Voice and Language/i }));
    expect(screen.getByText(/Simulated Voice Profiles/i)).toBeInTheDocument();

    // Tools tab
    await user.click(screen.getByRole('tab', { name: /Business Tools/i }));
    const verifyCheckbox = screen.getByLabelText(/Enable tool verify_driver/i);
    await user.click(verifyCheckbox);
    expect(verifyCheckbox).toBeChecked();

    // Safety tab shows mandatory non-bypassable rules
    await user.click(screen.getByRole('tab', { name: /Safety and Escalation/i }));
    expect(screen.getByText(/Mandatory Human Approval Actions \(Locked\)/i)).toBeInTheDocument();

    // Instructions tab: short instructions block simulated publish
    await user.click(screen.getByRole('tab', { name: /Instructions/i }));
    const sysInput = screen.getByLabelText(/System Instructions Configuration/i);
    await user.clear(sysInput);
    await user.type(sysInput, 'Too short');
    await user.click(screen.getByRole('button', { name: /Publish \(Sim\)/i }));

    const pubModal = await screen.findByRole('dialog');
    expect(
      within(pubModal).getByText(/Resolve configuration errors before publishing/i),
    ).toBeInTheDocument();
    expect(
      within(pubModal).getByRole('button', { name: /Confirm Simulated Publish/i }),
    ).toBeDisabled();
    await user.click(within(pubModal).getByRole('button', { name: /Cancel/i }));

    // Reset to template and save draft + publish cleanly
    await user.click(screen.getByRole('button', { name: /Reset to Template/i }));
    await user.click(screen.getByRole('button', { name: /Save Draft/i }));
    expect(await screen.findByText(/Draft saved cleanly/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Publish \(Sim\)/i }));
    const validModal = await screen.findByRole('dialog');
    await user.click(
      within(validModal).getByRole('button', { name: /Confirm Simulated Publish/i }),
    );
    await waitFor(() => {
      const agt = useVoiceAgentsStore.getState().agents.find((a) => a.id === 'agt-depot-03');
      expect(agt?.status).toBe('Published');
    });
  });

  it('executes simulated conversations, handles human approvals and tool failures cleanly, and respects reduced motion', async () => {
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

    render(
      <MemoryRouter initialEntries={['/app/voice-agents/agt-breakdown-01/test']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Test: FleetVoice Breakdown Agent/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Run Breakdown scenario (Tamil default or English)
    await user.selectOptions(screen.getByLabelText(/^Language$/i), 'English');
    await user.click(screen.getByRole('button', { name: /Start Test/i }));

    // Awaiting human approval event rendered in tool inspector
    const approveBtn = await screen.findByRole(
      'button',
      { name: /Approve \(Sim\)/i },
      { timeout: 6000 },
    );
    await user.click(approveBtn);
    expect(await screen.findByText(/Simulated human approval granted/i)).toBeInTheDocument();

    // Tool failure scenario refuses to mark success
    await user.selectOptions(screen.getByLabelText(/Test Scenario/i), 'tool-failure');
    await user.click(await screen.findByRole('button', { name: /Start Test/i }));
    expect(
      await screen.findByText(/I have NOT marked it delivered/i, {}, { timeout: 6000 }),
    ).toBeInTheDocument();

    matchMediaSpy.mockRestore();
  });

  it('creates versions, restores previous snapshot as draft, and protects routes by role', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/voice-agents/agt-breakdown-01/versions']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Version History/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Configuration Comparison/i)).toBeInTheDocument();

    const restoreBtns = screen.getAllByRole('button', { name: /Restore as Draft/i });
    await user.click(restoreBtns[1]);
    await waitFor(() => {
      const agt = useVoiceAgentsStore.getState().agents.find((a) => a.id === 'agt-breakdown-01');
      expect(agt?.status).toBe('Draft');
    });

    // Viewer role restriction check
    useAuthStore.getState().setSimulatedRole('Viewer');
    expect(
      await screen.findByRole(
        'heading',
        { name: /Access restricted for Agent Version History/i },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
  });
});
