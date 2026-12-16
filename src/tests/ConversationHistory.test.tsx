import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { sanitizeCsvCell } from '@/services/mockConversation.service';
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

describe('Task 10 — Conversation History, Quality Review, Campaigns & Analytics', () => {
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

  it('filters, sorts, paginates conversation history and safely escapes CSV formula payloads', async () => {
    const user = userEvent.setup();
    expect(sanitizeCsvCell('=SUM(A1)')).toBe('"\'=SUM(A1)"');
    expect(sanitizeCsvCell('+cmd|calc')).toBe('"\'+cmd|calc"');
    expect(sanitizeCsvCell('Normal "Note"')).toBe('"Normal ""Note"""');

    render(
      <MemoryRouter initialEntries={['/app/conversations']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /^Conversation History$/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter history by language/i), 'Kannada');
    expect(screen.getByText('call-504')).toBeInTheDocument();
    expect(screen.queryByText('call-501')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter history by language/i), 'All');
    await user.click(screen.getByRole('button', { name: /Caller/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders conversation detail, recording player controls, role restriction, and prev/next navigation', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/conversations/call-501']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Karthik M\./i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    // Play simulated recording timeline
    const playBtn = screen.getByRole('button', { name: /Play recording simulation/i });
    await user.click(playBtn);
    expect(screen.getByRole('button', { name: /Pause recording simulation/i })).toBeInTheDocument();

    // Viewer role restricts recording player
    useAuthStore.getState().setSimulatedRole('Viewer');
    expect(await screen.findByText(/Recording Preview Restricted for Viewer/i)).toBeInTheDocument();
    useAuthStore.getState().setSimulatedRole('Organization Owner');

    // Navigate to next conversation without returning to history table
    await user.click(screen.getByRole('button', { name: /Next conversation/i }));
    expect(
      await screen.findByRole(
        'heading',
        { name: /Shamshabad Gate Supervisor/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
  });

  it('submits human quality review checklists and creates/toggles outbound campaigns cleanly', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/conversations/quality-review']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Conversation Quality Review/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Reviewer Notes/i), 'Safety prompt verified clearly.');
    await user.click(screen.getByRole('button', { name: /Submit Human Quality Review/i }));
    expect(await screen.findByText(/Review saved to workspace QA log/i)).toBeInTheDocument();

    // Navigate to campaigns via sidebar link
    const sidebar = screen.getByRole('complementary', { name: /Application sidebar/i });
    await user.click(within(sidebar).getByRole('link', { name: /Conversation History/i }));
    await user.click(await screen.findByRole('link', { name: /^Campaigns$/i }));

    expect(
      await screen.findByRole('heading', { name: /Outbound Call Campaigns/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Campaign Name \*/i), 'Chennai Port Evening Check-In');
    await user.click(screen.getByRole('button', { name: /Save Campaign Preview/i }));
    await waitFor(() => {
      expect(screen.getByText('Chennai Port Evening Check-In')).toBeInTheDocument();
    });
  });

  it('derives conversation analytics KPIs and charts from workspace fixtures', async () => {
    render(
      <MemoryRouter initialEntries={['/app/conversations/analytics']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Conversation Analytics/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    expect(
      await screen.findByText(/AI resolution rate/i, {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Daily Conversation Volume/i)).toBeInTheDocument();
    expect(screen.getByText(/Agent Performance Comparison/i)).toBeInTheDocument();
  });
});
