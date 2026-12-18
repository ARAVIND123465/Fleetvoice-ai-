import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useDocumentProcessingStore } from '@/stores/documentProcessing.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useRetrievalPlaygroundStore } from '@/stores/retrievalPlayground.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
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

describe('Task 16 — Knowledge Base Dashboard, Collections CRUD, Workspace Isolation & Reduced Motion', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useKnowledgeBaseStore.getState().resetKnowledgeStore();
    useDocumentProcessingStore.getState().resetProcessingStore();
    useRetrievalPlaygroundStore.getState().resetRetrievalHistory();
    useVoiceAgentsStore.getState().resetStudio();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('renders Knowledge Base collections scoped to the active workspace without cross-tenant leaks', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/knowledge-base']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /AI Knowledge Base & RAG Management/i }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Fleet Operations SOPs' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vehicle Breakdown Recovery' })).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'West Hub Freight & Linehaul SOPs' }),
    ).not.toBeInTheDocument();

    // Switch to table view
    await user.click(screen.getByRole('button', { name: /Table view/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();

    // Switch workspace -> ws-west-freight
    useWorkspaceStore.getState().setActiveWorkspace('ws-west-freight');
    expect(
      await screen.findByRole('link', { name: 'West Hub Freight & Linehaul SOPs' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Vehicle Breakdown Recovery' }),
    ).not.toBeInTheDocument();
  });

  it('creates a Knowledge Base via the guided wizard and allows editing metadata', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/knowledge-base/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Create Knowledge Base/i }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Knowledge Base Name/i), 'Coastal Hub Dock SOPs');
    await user.type(
      screen.getByLabelText(/Operational Description/i),
      'Safety checks and dock turnaround windows for coastal hub depots.',
    );

    // Advance wizard through 6 steps
    for (let i = 0; i < 5; i += 1) {
      await user.click(screen.getByRole('button', { name: /Continue/i }));
    }

    await user.click(screen.getByRole('button', { name: /^Create Knowledge Base$/i }));

    expect(
      await screen.findByRole('heading', { name: /Coastal Hub Dock SOPs/i }),
    ).toBeInTheDocument();

    // Edit collection title
    const titleInput = screen.getByLabelText(/Edit collection title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Coastal Hub Dock & Yard SOPs');
    await user.click(screen.getByRole('button', { name: /Save Collection Details/i }));

    expect(await screen.findByText(/Collection metadata updated cleanly/i)).toBeInTheDocument();
  });

  it('blocks archiving a Knowledge Base referenced by an active mock Voice Agent', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/knowledge-base']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /AI Knowledge Base & RAG Management/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Archive Vehicle Breakdown Recovery/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Archive/i }));

    expect(
      await screen.findByText(
        /Cannot archive "Vehicle Breakdown Recovery" while referenced by active Voice Agent/i,
      ),
    ).toBeInTheDocument();
  });

  it('renders Knowledge Analytics smoothly when prefers-reduced-motion is enabled', async () => {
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
        <MemoryRouter initialEntries={['/app/knowledge-base/analytics']}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: /Knowledge Analytics & Coverage/i }),
      ).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
