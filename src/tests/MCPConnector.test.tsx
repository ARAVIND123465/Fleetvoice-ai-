import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { INITIAL_WORKFLOWS } from '@/data/workflowTemplates.mock';
import { startDeterministicWorkflowSimulation } from '@/services/workflowSimulation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useMcpStore } from '@/stores/mcp.store';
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

describe('Task 17 — MCP Connector Studio, Least-Privilege Discovery & Tool Playground', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useMcpStore.getState().resetMcpStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAdminAuth();
  });

  it('registers a planned MCP server via setup wizard with discovered tools disabled by default', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/mcp/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Add MCP Server Configuration/i }),
    ).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/Salem Depot Dispatch MCP Server/i),
      'Coimbatore Freight MCP',
    );
    await user.type(
      screen.getByPlaceholderText(/Describe which shipment, warehouse, or booking tools/i),
      'Read-only hub shipment lookups and bay scheduling.',
    );
    await user.click(screen.getByRole('button', { name: /Save MCP Configuration Preview/i }));

    expect(
      await screen.findByRole('heading', { name: /Coimbatore Freight MCP/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Unreviewed Discovery/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Disabled \(Review & Enable\)/i }),
    ).toBeInTheDocument();
  });

  it('runs simulated discovery, enforces disabled/unreviewed & schema checks, returns structured simulation data, and enforces approval gates', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/integrations/mcp/MCP-101']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /FleetVoice Logistics Control MCP/i }),
    ).toBeInTheDocument();

    // Run simulated tool discovery -> newly discovered tool stays disabled
    await user.click(screen.getByRole('button', { name: /Discover Tools \(Sim\)/i }));
    expect(
      await screen.findByText(/in Disabled state pending administrator review/i),
    ).toBeInTheDocument();

    // Switch to Tool Testing Playground tab
    await user.click(screen.getByRole('tab', { name: /Tool Testing Playground/i }));

    const toolSelect = screen.getByLabelText(/Select MCP tool/i);
    const argsBox = screen.getByLabelText(/MCP tool JSON arguments/i);
    const runBtn = screen.getByRole('button', { name: /Execute Simulated MCP Tool/i });

    // 1. Unreviewed/disabled tool prepare_freight_booking_request must be blocked
    await user.selectOptions(toolSelect, 'prepare_freight_booking_request');
    await user.click(runBtn);
    expect(await screen.findByText(/Blocked Permission/i)).toBeInTheDocument();

    // 2. Missing required field fails argument validation
    await user.selectOptions(toolSelect, 'get_shipment_details');
    fireEvent.change(argsBox, { target: { value: '{}' } });
    await user.click(runBtn);
    expect(
      await screen.findByText(
        /Argument validation failed: required field "shipment_id" is missing/i,
      ),
    ).toBeInTheDocument();

    // 3. Valid get_shipment_details returns structured SHP-4812 / VEH-1024 / INC-1024 fixture
    fireEvent.change(argsBox, { target: { value: '{"shipment_id": "SHP-4812"}' } });
    await user.click(runBtn);
    expect(await screen.findByText(/Completed \(Sim\)/i)).toBeInTheDocument();
    expect(screen.getByText(/"vehicle_id": "VEH-1024"/i)).toBeInTheDocument();
    expect(screen.getByText(/"incident_id": "INC-1024"/i)).toBeInTheDocument();

    // 4. Sensitive tool prepare_customer_notification stops in Awaiting approval
    await user.selectOptions(toolSelect, 'prepare_customer_notification');
    await user.click(runBtn);
    expect(await screen.findByText(/Awaiting approval/i)).toBeInTheDocument();
  });

  it('executes a workflow businessTool node bound to a simulated MCP tool', () => {
    const baseWf = INITIAL_WORKFLOWS[0];
    const triggerNode = baseWf.nodes.find((n) => n.type === 'trigger') ?? baseWf.nodes[0];
    const wfWithMcpNode: Workflow = {
      ...baseWf,
      nodes: [
        triggerNode,
        {
          id: 'n-mcp-sim',
          type: 'businessTool',
          position: { x: 240, y: 120 },
          data: {
            label: 'MCP Lookup get_shipment_details',
            subtitle: 'Simulated MCP tool step',
            category: 'Business Tools',
            nodeKind: 'businessTool',
            outputPreviewJson: '{}',
            config: {
              mcpServerId: 'MCP-101',
              mcpToolName: 'get_shipment_details',
            },
          },
        },
      ],
      edges: [
        {
          id: 'e-mcp-1',
          source: triggerNode.id,
          target: 'n-mcp-sim',
        },
      ],
    };

    const exec = startDeterministicWorkflowSimulation({
      workflow: wfWithMcpNode,
      triggerPayloadJson: '{"shipment":{"id":"SHP-4812"}}',
      isolatedTestRun: true,
    });

    expect(exec.status).toBe('Completed');
    expect(exec.nodeExecutions[1]?.outputJson).toContain('"vehicle_id": "VEH-1024"');
  });
});
