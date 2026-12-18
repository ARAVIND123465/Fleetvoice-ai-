import { lazy, Suspense, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useMcpStore } from '@/stores/mcp.store';
import { useWebhooksStore } from '@/stores/webhooks.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const IntegrationAnalyticsPanel = lazy(
  () => import('@/components/integrations/analytics/IntegrationAnalyticsPanel'),
);

export default function IntegrationAnalyticsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const connections = useIntegrationsStore((s) => s.connections);
  const logs = useIntegrationsStore((s) => s.logs);
  const events = useWebhooksStore((s) => s.events);
  const executions = useMcpStore((s) => s.executions);

  const wsConns = useMemo(
    () => connections.filter((c) => c.workspaceId === activeWorkspace.id),
    [connections, activeWorkspace.id],
  );
  const wsLogs = useMemo(
    () => logs.filter((l) => l.workspaceId === activeWorkspace.id),
    [logs, activeWorkspace.id],
  );
  const wsEvents = useMemo(
    () => events.filter((e) => e.workspaceId === activeWorkspace.id),
    [events, activeWorkspace.id],
  );
  const wsMcpExecs = useMemo(
    () => executions.filter((e) => e.workspaceId === activeWorkspace.id),
    [executions, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1400px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Ecosystem Telemetry`}
        title="Integration & MCP Analytics"
        description="Request volumes, simulated error trends, MCP tool executions, and connection health breakdown calculated strictly from mock workspace fixtures."
        badgeLabel="Illustrative Telemetry"
        badgeTone="powder"
        actions={
          <Link
            to="/app/integrations"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Integrations Hub
          </Link>
        }
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <IntegrationAnalyticsPanel
          connections={wsConns}
          logs={wsLogs}
          webhookEvents={wsEvents}
          mcpExecutions={wsMcpExecs}
        />
      </Suspense>
    </PageContainer>
  );
}
