import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { INITIAL_WORKFLOWS } from '@/data/workflowTemplates.mock';
import { applySafeStructuredMappings } from '@/services/dataMapping.service';
import { simulateConnectionHealthCheck } from '@/services/mockIntegration.service';
import { startDeterministicWorkflowSimulation } from '@/services/workflowSimulation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Workflow } from '@/types/workflow.types';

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

describe('Task 17 — Custom REST API Builder, Playground Presets, Data Mapping & Sync Preview', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useIntegrationsStore.getState().resetIntegrationsStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAdminAuth();
  });

  it('validates custom REST API builder fields and saves into workspace connectors', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/custom']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Custom REST API Connector/i }),
    ).toBeInTheDocument();

    // Submit without name triggers Zod validation error
    await user.click(screen.getByRole('button', { name: /Save Custom API Definition/i }));
    expect(await screen.findByText(/Connector name is required/i)).toBeInTheDocument();

    // Fill valid connector contract
    await user.type(
      screen.getByPlaceholderText(/Partner Carrier Sandbox API/i),
      'Chennai Hub Partner REST',
    );
    await user.click(screen.getByRole('button', { name: /Save Custom API Definition/i }));

    expect(
      await screen.findByText(/Created custom API connector "Chennai Hub Partner REST"/i),
    ).toBeInTheDocument();

    // Navigate to Playground
    await user.click(screen.getByRole('link', { name: /Open API Playground/i }));
    expect(
      await screen.findByRole('heading', { name: /REST API Testing Playground/i }),
    ).toBeInTheDocument();
  });

  it('executes mock HTTP scenarios (200, 401, 429, Timeout) in REST Playground without real network calls', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/api']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /REST API Testing Playground/i }),
    ).toBeInTheDocument();

    const presetSelect = screen.getByLabelText(/Select simulated HTTP response scenario/i);
    const sendBtn = screen.getByRole('button', { name: /Send Simulated Request/i });

    await user.selectOptions(presetSelect, '401 Unauthorized');
    await user.click(sendBtn);
    expect(await screen.findByText(/HTTP 401/i)).toBeInTheDocument();

    await user.selectOptions(presetSelect, '429 Rate limited');
    await user.click(sendBtn);
    expect(await screen.findByText(/HTTP 429/i)).toBeInTheDocument();

    await user.selectOptions(presetSelect, 'Timeout');
    await user.click(sendBtn);
    expect(await screen.findByText(/HTTP 504/i)).toBeInTheDocument();

    await user.selectOptions(presetSelect, '200 Successful');
    await user.click(sendBtn);
    expect(await screen.findByText(/HTTP 200/i)).toBeInTheDocument();
  });

  it('transforms JSON payloads safely via declarative field mappings and stages sync previews non-destructively', () => {
    const conn = useIntegrationsStore.getState().connections.find((c) => c.id === 'CONN-101');
    expect(conn).toBeDefined();
    if (!conn) return;

    const preview = applySafeStructuredMappings(
      JSON.stringify({
        external_order_id: 'ORD-9910',
        truck_number: 'KA-01-FB-2041',
        delivery_status: 'DELAYED',
      }),
      conn.dataMappings,
    );

    expect(preview.valid).toBe(true);
    expect(preview.transformedRecord['shipment.reference']).toBe('ORD-9910');
    expect(preview.transformedRecord['vehicle.registrationNumber']).toBe('KA-01-FB-2041');

    // Sync preview sets appliedWithoutApproval: false
    const job = useIntegrationsStore.getState().runSyncPreview('CONN-101');
    expect(job).not.toBeNull();
    expect(job?.appliedWithoutApproval).toBe(false);

    // Health evaluation derives metrics cleanly
    const health = simulateConnectionHealthCheck(conn);
    expect(health.state).toBe('Healthy');
    expect(health.simulatedLatencyMs).toBeGreaterThan(0);
  });

  it('executes a workflow businessTool node bound to a simulated REST integration connection', () => {
    const baseWf = INITIAL_WORKFLOWS[0];
    const triggerNode = baseWf.nodes.find((n) => n.type === 'trigger') ?? baseWf.nodes[0];
    const wfWithRestNode: Workflow = {
      ...baseWf,
      nodes: [
        triggerNode,
        {
          id: 'n-rest-sim',
          type: 'businessTool',
          position: { x: 240, y: 120 },
          data: {
            label: 'Fetch TMS Shipment via CONN-101',
            subtitle: 'Simulated REST lookup',
            category: 'Business Tools',
            nodeKind: 'businessTool',
            outputPreviewJson: '{}',
            config: {
              integrationConnectionId: 'CONN-101',
              apiMethod: 'GET',
              apiEndpointPath: '/shipments/SHP-4812',
            },
          },
        },
      ],
      edges: [
        {
          id: 'e-rest-1',
          source: triggerNode.id,
          target: 'n-rest-sim',
        },
      ],
    };

    const exec = startDeterministicWorkflowSimulation({
      workflow: wfWithRestNode,
      triggerPayloadJson: '{"shipment":{"id":"SHP-4812"}}',
      isolatedTestRun: true,
    });

    expect(exec.status).toBe('Completed');
    expect(exec.nodeExecutions[1]?.outputJson).toContain('SHP-4812');
  });
});
