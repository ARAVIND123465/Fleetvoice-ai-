import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { WORKFLOW_NODE_CATALOG } from '@/data/workflowNodes.mock';
import { WORKFLOW_TEMPLATES } from '@/data/workflowTemplates.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkflowEditorStore } from '@/stores/workflowEditor.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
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

describe('Task 15 — Workflow Studio, Templates, Canvas Editor & Workspace Isolation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useWorkflowsStore.getState().resetWorkflowsStore();
    useWorkflowEditorStore.getState().resetEditorStore();
    useWorkflowExecutionStore.getState().resetExecutionStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('renders Workflow Builder directory scoped by workspace without cross-tenant leaks', async () => {
    render(
      <MemoryRouter initialEntries={['/app/workflows']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Workflow Builder & Automation Studio/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/NH-44 Breakdown Recovery & Dispatch Approval/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Cold-Chain Reefer Thermal Excursion Escalation/i),
    ).not.toBeInTheDocument();

    // Switch to ws-coldchain workspace
    useWorkspaceStore.getState().setActiveWorkspace('ws-coldchain');
    expect(
      await screen.findByText(/Cold-Chain Reefer Thermal Excursion Escalation/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/NH-44 Breakdown Recovery & Dispatch Approval/i),
    ).not.toBeInTheDocument();
  });

  it('creates an editable workflow draft from the template marketplace without mutating source blueprints', async () => {
    const user = userEvent.setup();
    const originalNodeLabel = WORKFLOW_TEMPLATES[0].nodes[0].data.label;

    render(
      <MemoryRouter initialEntries={['/app/workflows/templates']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Workflow Template Library/i }),
    ).toBeInTheDocument();
    expect(WORKFLOW_TEMPLATES.length).toBe(16);

    const cloneButtons = screen.getAllByRole('button', { name: /Clone as Editable Draft/i });
    await user.click(cloneButtons[0]);

    expect(await screen.findByLabelText(/Workflow editor title/i)).toBeInTheDocument();

    // Modify cloned node in editor and verify original WORKFLOW_TEMPLATES blueprint is untouched
    const selectedId = useWorkflowEditorStore.getState().nodes[0].id;
    useWorkflowEditorStore
      .getState()
      .updateNodeData(selectedId, { label: 'Modified Clone Trigger' });
    expect(useWorkflowEditorStore.getState().nodes[0].data.label).toBe('Modified Clone Trigger');
    expect(WORKFLOW_TEMPLATES[0].nodes[0].data.label).toBe(originalNodeLabel);
  });

  it('supports accessible node creation, edge connection, node deletion, and undo/redo in the Visual Editor', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/workflows/WF-201/editor']}>
        <App />
      </MemoryRouter>,
    );

    const titleInput = await screen.findByLabelText(/Workflow editor title/i);
    expect(titleInput).toHaveValue('NH-44 Breakdown Recovery & Dispatch Approval');

    await waitFor(() => {
      expect(useWorkflowEditorStore.getState().nodes.length).toBeGreaterThan(0);
    });

    const initialCount = useWorkflowEditorStore.getState().nodes.length;
    const initialEdgeCount = useWorkflowEditorStore.getState().edges.length;

    // Add node via accessible Node Library button
    const firstCatalogItem = WORKFLOW_NODE_CATALOG[0];
    const addBtn = screen.getByRole('button', {
      name: `Add ${firstCatalogItem.name} to workflow`,
    });
    await user.click(addBtn);

    expect(useWorkflowEditorStore.getState().nodes.length).toBe(initialCount + 1);
    const addedNode = useWorkflowEditorStore.getState().nodes[initialCount];

    // Connect new node cleanly
    useWorkflowEditorStore.getState().onConnect({
      source: addedNode.id,
      target: useWorkflowEditorStore.getState().nodes[initialCount - 1].id,
      sourceHandle: null,
      targetHandle: null,
    });
    expect(useWorkflowEditorStore.getState().edges.length).toBe(initialEdgeCount + 1);

    // Undo edge + node add
    await user.click(screen.getByRole('button', { name: /Undo workflow edit/i }));
    expect(useWorkflowEditorStore.getState().edges.length).toBe(initialEdgeCount);

    await user.click(screen.getByRole('button', { name: /Undo workflow edit/i }));
    expect(useWorkflowEditorStore.getState().nodes.length).toBe(initialCount);

    // Redo node add then delete via deleteNodeById
    await user.click(screen.getByRole('button', { name: /Redo workflow edit/i }));
    expect(useWorkflowEditorStore.getState().nodes.length).toBe(initialCount + 1);

    const addedAgainId = useWorkflowEditorStore.getState().nodes[initialCount].id;
    useWorkflowEditorStore.getState().deleteNodeById(addedAgainId);
    expect(useWorkflowEditorStore.getState().nodes.length).toBe(initialCount);
  });

  it('respects prefers-reduced-motion cleanly in Visual Workflow Editor', async () => {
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
        <MemoryRouter initialEntries={['/app/workflows/WF-201/editor']}>
          <App />
        </MemoryRouter>,
      );

      expect(await screen.findByLabelText(/Workflow editor title/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Validate Workflow/i })).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
