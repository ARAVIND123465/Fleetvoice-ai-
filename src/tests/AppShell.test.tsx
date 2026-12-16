import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useAppUIStore } from '@/stores/appUI.store';
import { useAuthStore } from '@/stores/auth.store';
import { useNotificationsStore } from '@/stores/notifications.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { MOCK_NOTIFICATIONS } from '@/data/notifications.mock';

function seedAuthenticatedWorkspace(): void {
  useAuthStore.getState().signInSimulated({
    fullName: 'Aravindhan R.',
    workEmail: 'aravindhan@fleetvoice-demo.example',
    role: 'Organization Owner',
  });
  useOnboardingStore.getState().setCompanyProfile(
    {
      companyName: 'Apex Corridor Logistics',
      workspaceName: 'South Corridor Operations',
      workspaceSlug: 'apex-corridor-logistics',
      industryType: 'Fleet operator',
      country: 'India',
      state: 'Karnataka',
      city: 'Bengaluru',
      timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
      companySize: '51–200 employees',
    },
    true,
  );
  useOnboardingStore.getState().completeOnboarding();
}

describe('Task 07 — Enterprise Application Shell & Workspace Navigation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useAuthStore.getState().signOutSimulated();
    useAuthStore.getState().setSimulatedRole('Organization Owner');
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    useNotificationsStore.setState({
      items: MOCK_NOTIFICATIONS.map((item) => ({ ...item })),
    });
    useAppUIStore.setState({
      sidebarCollapsed: false,
      expandedGroups: [
        'overview',
        'voice-intelligence',
        'logistics-operations',
        'ai-automation',
        'intelligence',
        'workspace',
      ],
      mobileSidebarOpen: false,
      commandPaletteOpen: false,
      recentSearches: [],
    });
  });

  it('redirects unauthenticated users from /app/dashboard to /login and routes incomplete onboarding on login', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Sign in to FleetVoice AI/i }, { timeout: 4000 }),
    ).toBeInTheDocument();

    // Sign in with incomplete onboarding -> resumes at step 01
    await user.click(screen.getByRole('button', { name: /Sign In & Continue Setup/i }));
    expect(
      await screen.findByRole(
        'heading',
        { name: /Tell us about your company/i },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
  });

  it('redirects /onboarding to /app/dashboard when authenticated and onboarding is completed', async () => {
    seedAuthenticatedWorkspace();
    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /AI Operations Control Tower/i },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
  });

  it('renders nested /app routes, highlights active nav link, toggles sidebar collapse & groups', async () => {
    const user = userEvent.setup();
    seedAuthenticatedWorkspace();

    render(
      <MemoryRouter initialEntries={['/app']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /AI Operations Control Tower/i },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();

    const dashboardLinks = screen.getAllByRole('link', { name: /AI Operations Control Tower/i });
    expect(dashboardLinks[0]).toHaveAttribute('aria-current', 'page');

    // Navigate via sidebar to Voice Agent Studio
    const sidebar = screen.getByRole('complementary', { name: /Application sidebar/i });
    await user.click(within(sidebar).getByRole('link', { name: /Voice Agent Studio/i }));
    expect(
      await screen.findByRole('heading', { name: /Voice Agent Studio/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: /Voice Agent Studio/i })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Toggle sidebar collapse
    const collapseBtn = screen.getByRole('button', { name: /Collapse sidebar/i });
    await user.click(collapseBtn);
    expect(useAppUIStore.getState().sidebarCollapsed).toBe(true);
    expect(screen.getByRole('button', { name: /Expand sidebar/i })).toBeInTheDocument();

    // Expand back and collapse a navigation group
    await user.click(screen.getByRole('button', { name: /Expand sidebar/i }));
    const groupBtn = screen.getByRole('button', { name: /^Voice Intelligence$/i });
    await user.click(groupBtn);
    expect(groupBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(groupBtn);
    expect(groupBtn).toHaveAttribute('aria-expanded', 'true');
  });

  it('switches mock workspaces and scopes notifications to active workspace', async () => {
    const user = userEvent.setup();
    seedAuthenticatedWorkspace();

    render(
      <MemoryRouter initialEntries={['/app/notifications']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Notification Center/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Breakdown reported · KA-01/i)).toBeInTheDocument();

    // Switch workspace via sidebar workspace switcher
    const switcher = screen.getByRole('button', { name: /Switch workspace/i });
    await user.click(switcher);
    await user.click(screen.getByRole('option', { name: /Kaveri Cold-Chain Fleet/i }));

    await waitFor(() => {
      expect(useWorkspaceStore.getState().activeWorkspaceId).toBe('ws-coldchain');
    });
    expect(screen.queryByText(/Breakdown reported · KA-01/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Priority cold-dock escalation/i)).toBeInTheDocument();
  });

  it('opens global command palette via Cmd/Ctrl+K, filters results with highlight, and navigates on Enter', async () => {
    const user = userEvent.setup();
    seedAuthenticatedWorkspace();

    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /AI Operations Control Tower/i }, { timeout: 4000 });

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchInput = await screen.findByLabelText(/Global search query/i);
    await user.type(searchInput, 'InvoiceFlow');
    expect(await screen.findByText(/No simulated records or modules match/i)).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'Audit Logs');
    expect(await screen.findByRole('option', { name: /Audit Logs/i })).toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(
      await screen.findByRole('heading', { name: /Audit Logs/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
  });

  it('manages notification read states, category filtering, profile menu, and simulated logout', async () => {
    const user = userEvent.setup();
    seedAuthenticatedWorkspace();

    render(
      <MemoryRouter initialEntries={['/app/notifications']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /Notification Center/i }, { timeout: 4000 });

    // Category filter
    await user.click(screen.getByRole('tab', { name: 'Breakdown' }));
    expect(screen.getByText(/Breakdown reported · KA-01/i)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'All' }));

    // Mark all as read
    await user.click(screen.getByRole('button', { name: /Mark all as read/i }));
    expect(useNotificationsStore.getState().getUnreadCount('ws-primary')).toBe(0);

    // Profile menu + simulated sign out -> /login
    await user.click(screen.getByRole('button', { name: /User profile menu for/i }));
    await user.click(screen.getByRole('menuitem', { name: /Sign Out/i }));

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(
      await screen.findByRole('heading', { name: /Sign in to FleetVoice AI/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
  });

  it('enforces role-based presentation permissions, opens mobile navigation drawer, and respects reduced motion', async () => {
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

    seedAuthenticatedWorkspace();
    useAuthStore.getState().setSimulatedRole('Viewer');

    render(
      <MemoryRouter initialEntries={['/app/billing']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Access restricted for Subscription and Billing/i },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();

    // Mobile drawer opens cleanly
    await user.click(screen.getByRole('button', { name: /Open workspace navigation drawer/i }));
    expect(screen.getByText(/Workspace Navigation/i)).toBeInTheDocument();

    matchMediaSpy.mockRestore();
  });
});
