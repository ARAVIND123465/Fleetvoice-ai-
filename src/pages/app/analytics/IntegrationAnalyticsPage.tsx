import { lazy, Suspense, useMemo } from 'react';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useMcpStore } from '@/stores/mcp.store';
import { useWebhooksStore } from '@/stores/webhooks.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';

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
  const wsExecs = useMemo(
    () => executions.filter((e) => e.workspaceId === activeWorkspace.id),
    [executions, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Integrations & MCP Analytics"
        description="Simulated API request throughput, connector latency previews, webhook outcomes, and MCP tool runs across workspace fixtures."
        activePath="/app/analytics/integrations"
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <IntegrationAnalyticsPanel
          connections={wsConns}
          logs={wsLogs}
          webhookEvents={wsEvents}
          mcpExecutions={wsExecs}
        />
      </Suspense>
    </PageContainer>
  );
}
