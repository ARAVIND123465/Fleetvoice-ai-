import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIntegrationConnection } from '@/hooks/useIntegrationConnection';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConnectedApplicationsTable } from '@/components/integrations/connections/ConnectedApplicationsTable';

export default function ConnectedApplicationsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const {
    workspaceConnections,
    testConnectionHealth,
    pauseConnection,
    resumeConnection,
    disconnectConnection,
  } = useIntegrationConnection();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Active Connections`}
        title="Connected Applications"
        description="Inspect simulated connection states, test health checks, pause syncing, review dependencies, or safely disconnect apps."
        badgeLabel={`${workspaceConnections.length} Configured`}
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/integrations"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Integrations Hub
            </Link>
            <Link
              to="/app/integrations/marketplace"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Connect Application
            </Link>
          </>
        }
      />

      {notice ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {notice}
        </div>
      ) : null}

      {workspaceConnections.length === 0 ? (
        <EmptyState
          title="No connected applications in this workspace"
          description="Browse the Marketplace to configure a simulated connection."
          action={
            <Link to="/app/integrations/marketplace" className="btn-primary text-xs">
              Browse Marketplace
            </Link>
          }
        />
      ) : (
        <ConnectedApplicationsTable
          connections={workspaceConnections}
          onTestConnection={(id) => {
            const res = testConnectionHealth(id);
            if (res) {
              setNotice(
                `Tested ${res.connectionName}: ${res.health.state} (${res.health.simulatedLatencyMs}ms).`,
              );
            }
          }}
          onPauseConnection={(id) => {
            pauseConnection(id);
            setNotice(`Paused connection ${id}.`);
          }}
          onResumeConnection={(id) => {
            resumeConnection(id);
            setNotice(`Resumed simulated connection ${id}.`);
          }}
          onDisconnect={(id) => {
            const res = disconnectConnection(id);
            setNotice(res.warning ?? `Disconnected ${id} safely.`);
          }}
        />
      )}
    </PageContainer>
  );
}
