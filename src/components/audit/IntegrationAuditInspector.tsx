import { Plug } from 'lucide-react';
import { Link } from 'react-router-dom';
import { redactAuditText } from '@/services/audit.service';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useMcpStore } from '@/stores/mcp.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function IntegrationAuditInspector({ workspaceId }: { workspaceId: string }): JSX.Element {
  const logs = useIntegrationsStore((s) => s.logs);
  const executions = useMcpStore((s) => s.executions);

  const wsLogs = logs.filter((l) => l.workspaceId === workspaceId);
  const wsMcp = executions.filter((m) => m.workspaceId === workspaceId);

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Shared Integration &amp; MCP Trail:</strong> Reuses existing Integration and MCP
        execution logs cleanly with authorization headers, secrets, and payloads redacted.
      </div>

      <section className="space-y-3">
        <strong className="block font-display text-base font-semibold text-navy">
          REST &amp; Webhook Connector Logs ({wsLogs.length})
        </strong>
        {wsLogs.map((log) => (
          <article key={log.id} className="fv-card space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                <strong className="text-navy">
                  {log.connectionName} · {log.operationType}
                </strong>
                <span className="font-mono text-[10px] text-navy-muted">{log.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-navy">HTTP {log.responseStatus}</span>
                <StatusBadge tone={log.status === 'Succeeded' ? 'success' : 'coral'}>
                  {log.status}
                </StatusBadge>
              </div>
            </div>
            <div className="text-[11px] text-navy-muted">
              Entity: <strong className="text-navy">{log.relatedEntity}</strong> · Retries:{' '}
              {log.retryCount} · Duration: {log.durationMs}ms · {log.timestamp}
            </div>
            <pre className="overflow-x-auto rounded-xl border border-navy/10 bg-frost/75 p-2.5 font-mono text-[10px] text-navy">
              {redactAuditText(log.sanitizedResponseJson)}
            </pre>
            <Link
              to={`/app/integrations/connections/${log.connectionId}`}
              className="inline-block font-semibold text-coral-deep hover:underline"
            >
              Inspect Connection {log.connectionId} →
            </Link>
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <strong className="block font-display text-base font-semibold text-navy">
          MCP Tool Execution Audit ({wsMcp.length})
        </strong>
        {wsMcp.map((ex) => (
          <article key={ex.id} className="fv-card space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="font-mono text-navy">
                {ex.toolName} ({ex.serverId})
              </strong>
              <StatusBadge tone={ex.status === 'Completed (Sim)' ? 'success' : 'coral'}>
                {ex.status}
              </StatusBadge>
            </div>
            <div className="text-[11px] text-navy-muted">
              Execution ID: {ex.id} · Duration: {ex.durationMs}ms · Approval:{' '}
              {ex.linkedApprovalId ?? 'Policy Checked'} · {ex.executedAt}
            </div>
            <Link
              to={`/app/integrations/mcp/${ex.serverId}`}
              className="inline-block font-semibold text-navy hover:underline"
            >
              Inspect MCP Server {ex.serverId} →
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}
