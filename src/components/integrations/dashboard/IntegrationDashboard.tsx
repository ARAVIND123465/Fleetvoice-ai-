import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  Cpu,
  Plug,
  RefreshCw,
  ScrollText,
  Store,
  Webhook,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { INTEGRATION_CATALOG } from '@/data/integrations.mock';
import { calculateIntegrationKPIs } from '@/services/mockIntegration.service';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useMcpStore } from '@/stores/mcp.store';
import { useWebhooksStore } from '@/stores/webhooks.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConnectionStatusBadge, HealthStateBadge } from '../connections/ConnectionStatusBadge';
import { IntegrationKPICard } from './IntegrationKPICard';

export function IntegrationDashboard(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allConnections = useIntegrationsStore((s) => s.connections);
  const allSyncJobs = useIntegrationsStore((s) => s.syncJobs);
  const allLogs = useIntegrationsStore((s) => s.logs);
  const apiHistory = useIntegrationsStore((s) => s.apiHistory);
  const allEvents = useWebhooksStore((s) => s.events);
  const allMcpServers = useMcpStore((s) => s.servers);

  const wsConnections = useMemo(
    () => allConnections.filter((c) => c.workspaceId === activeWorkspace.id),
    [allConnections, activeWorkspace.id],
  );
  const wsSyncs = useMemo(
    () => allSyncJobs.filter((j) => j.workspaceId === activeWorkspace.id),
    [allSyncJobs, activeWorkspace.id],
  );
  const wsLogs = useMemo(
    () => allLogs.filter((l) => l.workspaceId === activeWorkspace.id),
    [allLogs, activeWorkspace.id],
  );
  const wsEvents = useMemo(
    () => allEvents.filter((e) => e.workspaceId === activeWorkspace.id),
    [allEvents, activeWorkspace.id],
  );
  const wsServers = useMemo(
    () => allMcpServers.filter((s) => s.workspaceId === activeWorkspace.id),
    [allMcpServers, activeWorkspace.id],
  );

  const kpis = useMemo(
    () =>
      calculateIntegrationKPIs({
        catalog: INTEGRATION_CATALOG,
        connections: wsConnections,
        syncJobs: wsSyncs,
        apiHistory: apiHistory,
        webhookEvents: wsEvents,
        mcpServers: wsServers,
      }),
    [wsConnections, wsSyncs, apiHistory, wsEvents, wsServers],
  );

  const categoryDistribution = useMemo(() => {
    const map = new Map<string, number>();
    wsConnections.forEach((c) => map.set(c.category, (map.get(c.category) ?? 0) + 1));
    return Array.from(map.entries());
  }, [wsConnections]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Ecosystem Control`}
        title="Integrations Marketplace & MCP Studio"
        description="Configure planned TMS, GPS, ERP, CRM, REST API, webhook, Voice AI, LLM, and Model Context Protocol connectors safely in frontend simulation mode."
        badgeLabel="Simulation Mode · No Real Credentials"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/integrations/marketplace"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              Browse Marketplace
            </Link>
            <Link
              to="/app/integrations/custom"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Add Custom Integration
            </Link>
            <Link
              to="/app/integrations/mcp"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Configure MCP Server
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap gap-2 text-xs">
        <Link
          to="/app/integrations/connected"
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <Plug className="h-3.5 w-3.5" aria-hidden="true" />
          Connected Apps ({wsConnections.length})
        </Link>
        <Link
          to="/app/integrations/api"
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <Activity className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          API Testing Playground
        </Link>
        <Link
          to="/app/integrations/webhooks"
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <Webhook className="h-3.5 w-3.5" aria-hidden="true" />
          Webhooks &amp; Inspector
        </Link>
        <Link
          to="/app/integrations/logs"
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
          Activity Logs ({wsLogs.length})
        </Link>
        <Link
          to="/app/integrations/analytics"
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          Analytics
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        <IntegrationKPICard
          label="Connectors"
          value={kpis.availableConnectors}
          icon={<Store className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <IntegrationKPICard
          label="Connected"
          value={kpis.connectedAppsCount}
          icon={<Plug className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <IntegrationKPICard
          label="Active (Sim)"
          value={kpis.activeConnectionsCount}
          icon={<CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />}
        />
        <IntegrationKPICard
          label="Attention"
          value={kpis.attentionNeededCount}
          icon={<AlertTriangle className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />}
          accent={kpis.attentionNeededCount > 0}
        />
        <IntegrationKPICard
          label="API Calls (Sim)"
          value={kpis.simulatedApiRequests}
          icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <IntegrationKPICard
          label="Webhooks"
          value={kpis.simulatedWebhookEvents}
          icon={<Webhook className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <IntegrationKPICard
          label="Sync OK"
          value={kpis.successfulSyncs}
          icon={<RefreshCw className="h-3.5 w-3.5 text-success" aria-hidden="true" />}
        />
        <IntegrationKPICard
          label="Sync Issues"
          value={kpis.failedSyncs}
          icon={<XCircle className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />}
          accent={kpis.failedSyncs > 0}
        />
        <IntegrationKPICard
          label="MCP Tools"
          value={kpis.availableMcpTools}
          icon={<Bot className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Connection Health Overview (Simulated)
          </strong>
          <ul className="space-y-2">
            {wsConnections.map((conn) => (
              <li
                key={conn.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3"
              >
                <div className="min-w-0">
                  <Link
                    to={`/app/integrations/connections/${conn.id}`}
                    className="block truncate font-semibold text-navy hover:text-coral-deep"
                  >
                    {conn.connectionName}
                  </Link>
                  <span className="text-[11px] text-navy-muted">
                    {conn.health.lastHealthCheck} · {conn.health.simulatedLatencyMs}ms
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <HealthStateBadge state={conn.health.state} />
                  <ConnectionStatusBadge status={conn.status} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Recent Integration Activity
          </strong>
          <ul className="space-y-2">
            {wsLogs.slice(0, 5).map((log) => (
              <li key={log.id} className="rounded-xl border border-navy/10 bg-frost/65 p-2.5">
                <div className="flex justify-between font-semibold text-navy">
                  <span>
                    {log.operationType} · {log.relatedEntity}
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      log.status === 'Failed' ? 'text-coral-deep' : 'text-success'
                    }`}
                  >
                    HTTP {log.responseStatus}
                  </span>
                </div>
                <span className="block text-[11px] text-navy-muted">
                  {log.connectionName} · {log.timestamp}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Configured Category Distribution
          </strong>
          {categoryDistribution.length === 0 ? (
            <p className="text-navy-muted">No workspace connections configured yet.</p>
          ) : (
            <ul className="space-y-2">
              {categoryDistribution.map(([cat, count]) => (
                <li
                  key={cat}
                  className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/65 px-3 py-2"
                >
                  <span className="font-semibold text-navy">{cat}</span>
                  <span className="font-mono font-bold text-coral-deep">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
