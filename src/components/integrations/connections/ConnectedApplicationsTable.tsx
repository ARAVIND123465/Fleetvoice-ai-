import { useState } from 'react';
import { Activity, Pause, Play, Settings, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { IntegrationConnection } from '@/types/integration.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ConnectionStatusBadge } from './ConnectionStatusBadge';

interface ConnectedApplicationsTableProps {
  connections: ReadonlyArray<IntegrationConnection>;
  onTestConnection: (id: string) => void;
  onPauseConnection: (id: string) => void;
  onResumeConnection: (id: string) => void;
  onDisconnect: (id: string) => void;
}

export function ConnectedApplicationsTable({
  connections,
  onTestConnection,
  onPauseConnection,
  onResumeConnection,
  onDisconnect,
}: ConnectedApplicationsTableProps): JSX.Element {
  const [confirmDisconnectTarget, setConfirmDisconnectTarget] =
    useState<IntegrationConnection | null>(null);

  return (
    <>
      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Connection</th>
                <th className="px-4 py-3 font-semibold">Integration &amp; Category</th>
                <th className="px-4 py-3 font-semibold">Environment</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Last Sync (Sim)</th>
                <th className="px-4 py-3 font-semibold">Success Rate</th>
                <th className="px-4 py-3 font-semibold">Dependencies</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {connections.map((conn) => (
                <tr key={conn.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/integrations/connections/${conn.id}`}
                      className="font-semibold text-navy hover:text-coral-deep"
                    >
                      {conn.connectionName}
                    </Link>
                    <p className="font-mono text-[10px] text-navy-muted">{conn.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-semibold text-navy">{conn.integrationName}</span>
                    <span className="text-[11px] text-navy-muted">{conn.category}</span>
                  </td>
                  <td className="px-4 py-3 text-navy">{conn.environment}</td>
                  <td className="px-4 py-3">
                    <ConnectionStatusBadge status={conn.status} />
                  </td>
                  <td className="px-4 py-3 text-navy-muted">{conn.syncConfig.lastSimulatedSync}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy">
                    {conn.health.successRatePct}%
                  </td>
                  <td className="px-4 py-3 text-[11px] text-navy-muted">
                    {conn.connectedWorkflowIds.length} workflows · {conn.connectedAgentIds.length}{' '}
                    agents
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onTestConnection(conn.id)}
                        aria-label={`Test connection ${conn.connectionName}`}
                        className="rounded-lg border border-navy/15 bg-frost px-2 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                      >
                        <Activity className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        Test
                      </button>
                      {conn.status === 'Paused' ? (
                        <button
                          type="button"
                          onClick={() => onResumeConnection(conn.id)}
                          aria-label={`Resume ${conn.connectionName}`}
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                        >
                          <Play className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          Resume
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPauseConnection(conn.id)}
                          aria-label={`Pause ${conn.connectionName}`}
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                        >
                          <Pause className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          Pause
                        </button>
                      )}
                      <Link
                        to={`/app/integrations/connections/${conn.id}/settings`}
                        aria-label={`Configure settings for ${conn.connectionName}`}
                        className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-navy hover:bg-powder-soft"
                      >
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {conn.status !== 'Simulated disconnected' ? (
                        <button
                          type="button"
                          aria-label={`Disconnect ${conn.connectionName}`}
                          onClick={() => setConfirmDisconnectTarget(conn)}
                          className="rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2 py-1 text-coral-ink hover:bg-coral-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={Boolean(confirmDisconnectTarget)}
        onOpenChange={(o) => !o && setConfirmDisconnectTarget(null)}
      >
        <DialogContent>
          <DialogTitle>Disconnect {confirmDisconnectTarget?.connectionName}?</DialogTitle>
          <DialogDescription>
            {(confirmDisconnectTarget?.connectedWorkflowIds.length ?? 0) +
              (confirmDisconnectTarget?.connectedAgentIds.length ?? 0) >
            0
              ? `Dependency Warning: This connection is referenced by ${confirmDisconnectTarget?.connectedWorkflowIds.length} workflow(s) and ${confirmDisconnectTarget?.connectedAgentIds.length} voice agent(s). Disconnecting halts simulated integration lookups for those dependents.`
              : 'No active workflows or voice agents reference this connection. Safe to disconnect in simulation mode.'}
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDisconnectTarget(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDisconnectTarget) onDisconnect(confirmDisconnectTarget.id);
                setConfirmDisconnectTarget(null);
              }}
              className="btn-primary text-xs"
            >
              Confirm Disconnect
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
