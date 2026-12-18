import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  exportIntegrationLogsToCsv,
  redactSensitiveFieldsJson,
} from '@/services/mockIntegration.service';
import type { IntegrationLog } from '@/types/integration.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function IntegrationLogTable({
  logs,
}: {
  logs: ReadonlyArray<IntegrationLog>;
}): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | IntegrationLog['status']>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.id.toLowerCase().includes(q) ||
        l.connectionName.toLowerCase().includes(q) ||
        l.relatedEntity.toLowerCase().includes(q) ||
        l.operationType.toLowerCase().includes(q)
      );
    });
  }, [logs, search, statusFilter]);

  const handleExport = () => {
    const csv = exportIntegrationLogsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fleetvoice-simulated-integration-logs.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            type="search"
            aria-label="Search integration logs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search log ID, connection, shipment/entity..."
            className="min-w-[220px] flex-1 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          <select
            aria-label="Filter integration logs by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | IntegrationLog['status'])}
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            <option value="Succeeded">Succeeded</option>
            <option value="Failed">Failed</option>
            <option value="Degraded">Degraded</option>
            <option value="Awaiting Approval">Awaiting Approval</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Sanitized CSV
        </button>
      </div>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Log ID</th>
                <th className="px-4 py-3 font-semibold">Connection</th>
                <th className="px-4 py-3 font-semibold">Operation / Entity</th>
                <th className="px-4 py-3 font-semibold">Duration</th>
                <th className="px-4 py-3 font-semibold">Response</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {filtered.map((log) => {
                const isOpen = expandedId === log.id;
                return (
                  <tr key={log.id} className="align-top hover:bg-frost/50">
                    <td className="px-4 py-3 font-mono font-semibold text-navy">
                      {log.id}
                      <span className="block text-[10px] text-navy-muted">{log.timestamp}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/app/integrations/connections/${log.connectionId}`}
                        className="font-semibold text-navy hover:text-coral-deep"
                      >
                        {log.connectionName}
                      </Link>
                      {log.relatedWorkflowExecutionId ? (
                        <Link
                          to={`/app/workflows/executions/${log.relatedWorkflowExecutionId}`}
                          className="block text-[10px] font-semibold text-coral-deep hover:underline"
                        >
                          Workflow: {log.relatedWorkflowExecutionId}
                        </Link>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-navy">
                      {log.operationType} · <span className="font-mono">{log.relatedEntity}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-navy">{log.durationMs}ms</td>
                    <td className="px-4 py-3 font-mono text-navy">HTTP {log.responseStatus}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={
                          log.status === 'Succeeded'
                            ? 'success'
                            : log.status === 'Failed' || log.status === 'Degraded'
                              ? 'coral'
                              : 'powder'
                        }
                      >
                        {log.status}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : log.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 font-semibold text-navy"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3 w-3" aria-hidden="true" />
                        )}
                        Inspect JSON
                      </button>
                      {isOpen ? (
                        <div className="mt-2 space-y-2 rounded-xl border border-navy/15 bg-navy p-3 text-left text-frost">
                          <div>
                            <span className="text-[10px] uppercase text-powder">
                              Sanitized Request
                            </span>
                            <pre className="overflow-auto font-mono text-[10px]">
                              {redactSensitiveFieldsJson(log.sanitizedRequestJson)}
                            </pre>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase text-powder">
                              Sanitized Response
                            </span>
                            <pre className="overflow-auto font-mono text-[10px]">
                              {redactSensitiveFieldsJson(log.sanitizedResponseJson)}
                            </pre>
                          </div>
                          {log.errorDetail ? (
                            <p className="font-semibold text-coral">{log.errorDetail}</p>
                          ) : null}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
