import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import {
  computeFieldDiff,
  createAppendOnlyAuditEvent,
  exportAuditEventsToSanitizedCsv,
  groupCorrelatedEvents,
  redactAuditText,
} from '@/services/audit.service';
import { useAuditStore } from '@/stores/audit.store';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePermissionsStore } from '@/stores/permissions.store';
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

describe('Task 21 — Append-Only Audit Logs, Correlation Chain, Redaction & Field Diffs', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    usePermissionsStore.getState().resetPermissionsStore();
    useAuditStore.getState().resetAuditStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('enforces append-only immutability, deduplicates by idempotencyKey, redacts secrets/PII, and neutralizes CSV formulas', () => {
    const first = createAppendOnlyAuditEvent([], {
      workspaceId: 'ws-primary',
      organizationId: 'ORG-SF-01',
      actorId: 'USR-1',
      actorType: 'Human user',
      actorDisplayName: 'Aravindhan R.',
      actorRole: 'Organization Owner',
      eventCategory: 'Integrations',
      actionType: 'connector.updated',
      moduleLabel: 'Integrations',
      targetEntityType: 'Integration',
      targetEntityId: 'CON-1',
      eventSource: 'UI',
      outcome: 'Succeeded',
      severity: 'Medium',
      previousValueSummary: 'Old token sk-live123456',
      updatedValueSummary: 'Updated email admin@southfreight.example',
      correlationId: 'CORR-TEST-1',
      idempotencyKey: 'idem-unique-1',
      rawMetadata: {
        apiKey: 'secret-value-999',
        cardPan: '4111 2222 3333 4444',
        cardNumber: '4111 2222 3333 4444',
        note: '=CMD|calc',
      },
    });

    expect(first.accepted).toBe(true);
    expect(first.event).toBeDefined();
    expect(Object.isFrozen(first.event)).toBe(true);
    expect(first.event?.previousValueSummary).toContain('[REDACTED_TOKEN]');
    expect(first.event?.updatedValueSummary).toContain('ad****@southfreight.example');
    expect(first.event?.sanitizedMetadata.apiKey).toBe('[REDACTED]');
    expect(first.event?.sanitizedMetadata.cardPan).toBe('[REDACTED]');
    expect(first.event?.sanitizedMetadata.cardNumber).toBe('[REDACTED_NUMBER]');
    expect(redactAuditText('Bearer mysecret123')).toBe('[REDACTED_TOKEN]');

    const dup = createAppendOnlyAuditEvent([first.event!], {
      workspaceId: 'ws-primary',
      organizationId: 'ORG-SF-01',
      actorId: 'USR-1',
      actorType: 'Human user',
      actorDisplayName: 'Aravindhan R.',
      actorRole: 'Organization Owner',
      eventCategory: 'Integrations',
      actionType: 'connector.updated',
      moduleLabel: 'Integrations',
      targetEntityType: 'Integration',
      targetEntityId: 'CON-1',
      eventSource: 'UI',
      outcome: 'Succeeded',
      severity: 'Medium',
      previousValueSummary: 'Dup',
      updatedValueSummary: 'Dup',
      correlationId: 'CORR-TEST-1',
      idempotencyKey: 'idem-unique-1',
    });
    expect(dup.accepted).toBe(false);
    expect(dup.duplicateBlocked).toBe(true);

    const diff = computeFieldDiff(
      { status: 'Open', note: 'Old' },
      { status: 'Resolved', owner: 'Priya N.' },
    );
    expect(diff.find((r) => r.field === 'status')?.kind).toBe('modified');
    expect(diff.find((r) => r.field === 'note')?.kind).toBe('removed');
    expect(diff.find((r) => r.field === 'owner')?.kind).toBe('added');

    const maliciousCsv = exportAuditEventsToSanitizedCsv([
      {
        ...first.event!,
        updatedValueSummary: '=HYPERLINK("http://evil.example","Click")',
      },
    ]);
    expect(maliciousCsv).toContain(`"'=HYPERLINK`);
  });

  it('renders /app/audit-logs explorer, filters events cleanly, and displays the 10-step CORR-KA01-904 chain', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/audit-logs']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Audit Logs & Operational Governance/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/CORR-KA01-904/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/10 linked step\(s\)/i)).toBeInTheDocument();

    const chain = groupCorrelatedEvents(
      useAuditStore.getState().events.filter((e) => e.workspaceId === 'ws-primary'),
      'CORR-KA01-904',
    );
    expect(chain).toHaveLength(10);
    expect(chain.some((e) => e.correlatedStage === 'Approved')).toBe(true);
    expect(chain.some((e) => e.correlatedStage === 'Executed')).toBe(true);

    const searchInput = screen.getByRole('searchbox', { name: /Search audit events/i });
    await user.type(searchInput, 'AUD-1011');
    expect(screen.getByText(/Showing 1 of/i)).toBeInTheDocument();
  });

  it('displays event diff and appends separate review note on /app/audit-logs/AUD-1006 while isolating cross-workspace event AUD-2001', async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/audit-logs/AUD-1006']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Event AUD-1006/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Before vs\. After State Comparison \(Redacted\)/i),
    ).toBeInTheDocument();

    const noteInput = screen.getByLabelText(/Append separate audit review note/i);
    await user.type(noteInput, 'Confirmed supervisor approval preceded recovery execution.');
    await user.click(screen.getByRole('button', { name: /Append Review Note/i }));

    expect(
      await screen.findByText(/Confirmed supervisor approval preceded recovery execution\./i),
    ).toBeInTheDocument();

    unmount();

    // Workspace isolation: AUD-2001 belongs to ws-west-freight and must not load in ws-primary
    render(
      <MemoryRouter initialEntries={['/app/audit-logs/AUD-2001']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Event Not Accessible in Active Workspace/i),
    ).toBeInTheDocument();
  });
});
