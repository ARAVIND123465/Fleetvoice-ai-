import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { canRoleAccessRoute } from '@/config/permissions';
import {
  exportIntegrationLogsToCsv,
  redactSensitiveFieldsJson,
} from '@/services/mockIntegration.service';
import { useAuthStore } from '@/stores/auth.store';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useMcpStore } from '@/stores/mcp.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

describe('Task 17 — Role Permissions, Least-Privilege Tools, Cross-Module Integration & Redaction', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useIntegrationsStore.getState().resetIntegrationsStore();
    useMcpStore.getState().resetMcpStore();
    useVoiceAgentsStore.getState().resetStudio();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
  });

  it('enforces admin-only RBAC across integration and MCP routes', () => {
    expect(canRoleAccessRoute('Organization Owner', '/app/integrations')).toBe(true);
    expect(canRoleAccessRoute('Organization Admin', '/app/integrations')).toBe(true);
    expect(canRoleAccessRoute('Organization Admin', '/app/integrations/mcp')).toBe(true);
    expect(canRoleAccessRoute('Viewer', '/app/integrations')).toBe(false);
    expect(canRoleAccessRoute('Dispatcher', '/app/integrations/custom')).toBe(false);
    expect(canRoleAccessRoute('Fleet Manager', '/app/integrations/mcp/MCP-101')).toBe(false);

    // Non-admin user visiting /app/integrations is denied access
    useAuthStore.getState().signInSimulated({
      fullName: 'Dispatch Operator',
      workEmail: 'dispatch@fleetvoice-demo.example',
      role: 'Viewer',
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

    render(
      <MemoryRouter initialEntries={['/app/integrations']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole('heading', { name: /Integrations Marketplace & MCP Studio/i }),
    ).not.toBeInTheDocument();
  });

  it('requires explicit administrator review before newly disabled MCP tools can execute', () => {
    const store = useMcpStore.getState();
    const blocked = store.runMcpToolTest({
      serverId: 'MCP-101',
      toolName: 'prepare_freight_booking_request',
      argumentsJson: '{"shipment_id":"SHP-4812","corridor":"Salem -> Coimbatore"}',
    });
    expect(blocked?.status).toBe('Blocked Permission');

    store.toggleToolPermission('MCP-101', 'mcpt-8');
    const nowGated = useMcpStore.getState().runMcpToolTest({
      serverId: 'MCP-101',
      toolName: 'prepare_freight_booking_request',
      argumentsJson: '{"shipment_id":"SHP-4812","corridor":"Salem -> Coimbatore"}',
    });
    // Tool is now reviewed/enabled, and still safely stops at mandatory approval gate!
    expect(nowGated?.status).toBe('Awaiting approval');
  });

  it('connects workspace connectors cleanly inside Knowledge Base upload sources', async () => {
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

    render(
      <MemoryRouter initialEntries={['/app/knowledge-base/upload']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Planned External Sync Connectors/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Configure Connectors in Marketplace/i }),
    ).toHaveAttribute('href', '/app/integrations/marketplace');
  });

  it('redacts sensitive secrets from logs and protects CSV exports from formula injection', () => {
    const redacted = redactSensitiveFieldsJson(
      JSON.stringify({
        apiKey: 'secret-value-123',
        authorization: 'Bearer top-secret',
        phone: '+91-9800000001',
        shipmentId: 'SHP-4812',
      }),
    );

    expect(redacted).toContain('***REDACTED***');
    expect(redacted).not.toContain('secret-value-123');
    expect(redacted).not.toContain('+91-9800000001');
    expect(redacted).toContain('SHP-4812');

    const csv = exportIntegrationLogsToCsv([
      {
        id: '=SUM(A1:A2)',
        workspaceId: 'ws-primary',
        integrationId: 'int-tms-api',
        connectionId: 'CONN-101',
        connectionName: '+CMD|calc',
        operationType: 'REST Call',
        relatedEntity: '@ALERT',
        timestamp: '14:25 IST',
        durationMs: 110,
        responseStatus: 200,
        retryCount: 0,
        status: 'Succeeded',
        sanitizedRequestJson: '{}',
        sanitizedResponseJson: '{}',
      },
    ]);

    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("'+CMD|calc");
    expect(csv).toContain("'@ALERT");
  });
});
