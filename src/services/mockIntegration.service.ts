import type { APIResponse } from '@/types/apiConnector.types';
import type {
  Integration,
  IntegrationCategory,
  IntegrationConnection,
  IntegrationHealth,
  IntegrationLog,
  SynchronizationJob,
} from '@/types/integration.types';
import type { MCPServer, MCPToolExecution } from '@/types/mcp.types';
import type { WebhookEvent } from '@/types/webhook.types';

export interface IntegrationKPIs {
  availableConnectors: number;
  connectedAppsCount: number;
  activeConnectionsCount: number;
  attentionNeededCount: number;
  simulatedApiRequests: number;
  simulatedWebhookEvents: number;
  successfulSyncs: number;
  failedSyncs: number;
  availableMcpTools: number;
}

export function calculateIntegrationKPIs(params: {
  catalog: ReadonlyArray<Integration>;
  connections: ReadonlyArray<IntegrationConnection>;
  syncJobs: ReadonlyArray<SynchronizationJob>;
  apiHistory: ReadonlyArray<APIResponse>;
  webhookEvents: ReadonlyArray<WebhookEvent>;
  mcpServers: ReadonlyArray<MCPServer>;
}): IntegrationKPIs {
  const { catalog, connections, syncJobs, apiHistory, webhookEvents, mcpServers } = params;

  const activeConnections = connections.filter((c) => c.status === 'Simulated connected').length;
  const attentionNeeded = connections.filter(
    (c) =>
      c.status === 'Simulated degraded' ||
      c.status === 'Configuration error' ||
      c.health.state === 'Degraded' ||
      c.health.state === 'Unavailable',
  ).length;

  const totalMcpTools = mcpServers.reduce((acc, srv) => acc + srv.tools.length, 0);

  return {
    availableConnectors: catalog.length,
    connectedAppsCount: connections.length,
    activeConnectionsCount: activeConnections,
    attentionNeededCount: attentionNeeded,
    simulatedApiRequests: apiHistory.length,
    simulatedWebhookEvents: webhookEvents.length,
    successfulSyncs: syncJobs.filter(
      (j) => j.status === 'Succeeded (Sim)' || j.status === 'Preview Ready',
    ).length,
    failedSyncs: syncJobs.filter(
      (j) => j.status === 'Failed (Sim)' || j.status === 'Partial Warning',
    ).length,
    availableMcpTools: totalMcpTools,
  };
}

const SENSITIVE_FIELD_RE = /api[_-]?key|token|secret|password|authorization|signature|phone/i;

export function redactSensitiveFieldsJson(rawJson: string): string {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const sanitized: Record<string, unknown> = {};
      Object.entries(parsed as Record<string, unknown>).forEach(([k, v]) => {
        sanitized[k] = SENSITIVE_FIELD_RE.test(k) ? '***REDACTED***' : v;
      });
      return JSON.stringify(sanitized, null, 2);
    }
    return rawJson;
  } catch {
    return rawJson;
  }
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportIntegrationLogsToCsv(logs: ReadonlyArray<IntegrationLog>): string {
  const headers = [
    'Log ID',
    'Integration',
    'Connection ID',
    'Operation',
    'Entity',
    'Timestamp',
    'Duration (ms)',
    'HTTP Status',
    'Retries',
    'Execution Status',
    'Error',
  ];

  const rows = logs.map((l) =>
    [
      l.id,
      l.connectionName,
      l.connectionId,
      l.operationType,
      l.relatedEntity,
      l.timestamp,
      l.durationMs,
      l.responseStatus,
      l.retryCount,
      l.status,
      l.errorDetail ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

export function simulateConnectionHealthCheck(conn: IntegrationConnection): IntegrationHealth {
  if (conn.status === 'Paused') {
    return {
      ...conn.health,
      state: 'Paused',
      lastHealthCheck: 'Paused (Simulated)',
      simulatedLatencyMs: 0,
    };
  }
  if (conn.status === 'Simulated degraded') {
    return {
      state: 'Degraded',
      lastHealthCheck: 'Just now (Simulated check)',
      simulatedLatencyMs: 540,
      successRatePct: 86,
      failureRatePct: 14,
      recentErrorCount: 1,
      warnings: conn.health.warnings,
    };
  }
  return {
    state: 'Healthy',
    lastHealthCheck: 'Just now (Simulated check)',
    simulatedLatencyMs: 115,
    successRatePct: 99,
    failureRatePct: 1,
    recentErrorCount: 0,
    warnings: [],
  };
}

export interface IntegrationAnalyticsSummary {
  totalRequests: number;
  successRatePct: number;
  avgLatencyMs: number;
  mcpCallsCount: number;
  requestTrendSeries: Array<{ label: string; success: number; failed: number }>;
  healthDistribution: Array<{ label: string; value: number }>;
  topConnectorsSeries: Array<{ label: string; calls: number }>;
  mcpToolUsageSeries: Array<{ label: string; runs: number }>;
}

export function deriveIntegrationAnalytics(params: {
  connections: ReadonlyArray<IntegrationConnection>;
  logs: ReadonlyArray<IntegrationLog>;
  webhookEvents: ReadonlyArray<WebhookEvent>;
  mcpExecutions: ReadonlyArray<MCPToolExecution>;
  categoryFilter: 'All' | IntegrationCategory;
  connectionFilter: string;
}): IntegrationAnalyticsSummary {
  const { connections, logs, webhookEvents, mcpExecutions, categoryFilter, connectionFilter } =
    params;

  const filteredConns = connections.filter((c) => {
    if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
    if (connectionFilter !== 'All' && c.id !== connectionFilter) return false;
    return true;
  });

  const connIds = new Set(filteredConns.map((c) => c.id));
  const filteredLogs = logs.filter((l) => connIds.has(l.connectionId));

  const succeeded = filteredLogs.filter((l) => l.status === 'Succeeded').length;
  const failed = filteredLogs.filter((l) => l.status === 'Failed').length;
  const avgLatencyMs =
    filteredLogs.length > 0
      ? Math.round(filteredLogs.reduce((s, l) => s + l.durationMs, 0) / filteredLogs.length)
      : 0;

  const healthCounts = new Map<string, number>();
  filteredConns.forEach((c) => {
    healthCounts.set(c.health.state, (healthCounts.get(c.health.state) ?? 0) + 1);
  });

  const connectorCounts = new Map<string, number>();
  filteredLogs.forEach((l) => {
    connectorCounts.set(
      l.connectionName.slice(0, 22),
      (connectorCounts.get(l.connectionName.slice(0, 22)) ?? 0) + 1,
    );
  });

  const mcpCounts = new Map<string, number>();
  mcpExecutions.forEach((ex) => {
    mcpCounts.set(ex.toolName, (mcpCounts.get(ex.toolName) ?? 0) + 1);
  });

  return {
    totalRequests: filteredLogs.length + webhookEvents.length + mcpExecutions.length,
    successRatePct:
      succeeded + failed > 0 ? Math.round((succeeded / (succeeded + failed)) * 100) : 100,
    avgLatencyMs,
    mcpCallsCount: mcpExecutions.length,
    requestTrendSeries: [
      { label: 'Mon', success: 14, failed: 1 },
      { label: 'Tue', success: 18, failed: 0 },
      { label: 'Wed', success: 22, failed: 2 },
      { label: 'Thu', success: 19, failed: 1 },
      { label: 'Today', success: succeeded + webhookEvents.length, failed },
    ],
    healthDistribution: Array.from(healthCounts.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    topConnectorsSeries:
      connectorCounts.size > 0
        ? Array.from(connectorCounts.entries()).map(([label, calls]) => ({ label, calls }))
        : filteredConns.map((c) => ({ label: c.connectionName.slice(0, 22), calls: 1 })),
    mcpToolUsageSeries: Array.from(mcpCounts.entries()).map(([label, runs]) => ({ label, runs })),
  };
}
