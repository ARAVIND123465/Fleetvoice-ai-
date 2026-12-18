import { Cpu, Pause, Play, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MCPServer } from '@/types/mcp.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface MCPServerCardProps {
  server: MCPServer;
  onDiscoverTools: (serverId: string) => void;
  onTogglePause: (serverId: string, nextStatus: MCPServer['status']) => void;
  onRemove: (serverId: string) => void;
}

export function MCPServerCard({
  server,
  onDiscoverTools,
  onTogglePause,
  onRemove,
}: MCPServerCardProps): JSX.Element {
  const enabledTools = server.tools.filter((t) => t.enabled).length;

  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <Link
              to={`/app/integrations/mcp/${server.id}`}
              className="font-display text-lg font-semibold text-navy hover:text-coral-deep"
            >
              {server.name}
            </Link>
          </div>
          <StatusBadge
            tone={
              server.status === 'Simulated connected'
                ? 'success'
                : server.status === 'Paused'
                  ? 'coral'
                  : 'powder'
            }
          >
            {server.status}
          </StatusBadge>
        </div>

        <p className="text-navy-muted">{server.description}</p>

        <div className="rounded-xl border border-navy/10 bg-frost/70 p-2.5 font-mono text-[11px] text-navy">
          <div>Transport: {server.transport}</div>
          <div className="truncate text-navy-muted">{server.endpointPlaceholder}</div>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-navy">
          <span className="rounded-lg bg-powder-soft/60 px-2 py-0.5">
            {enabledTools}/{server.tools.length} Tools Enabled
          </span>
          <span className="rounded-lg bg-frost px-2 py-0.5">
            {server.resources.length} Resources
          </span>
          <span className="rounded-lg bg-frost px-2 py-0.5">{server.prompts.length} Prompts</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-navy/10 pt-3">
        <Link
          to={`/app/integrations/mcp/${server.id}`}
          className="inline-flex min-h-[32px] items-center rounded-lg bg-navy px-3 font-semibold text-frost hover:bg-navy-mid"
        >
          Inspect &amp; Test Tools
        </Link>
        <button
          type="button"
          onClick={() => onDiscoverTools(server.id)}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <Search className="h-3 w-3" aria-hidden="true" />
          Discover Tools
        </button>
        {server.status === 'Paused' ? (
          <button
            type="button"
            onClick={() => onTogglePause(server.id, 'Simulated connected')}
            aria-label={`Resume ${server.name}`}
            className="inline-flex min-h-[32px] items-center rounded-lg border border-navy/15 bg-surface px-2 text-navy"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onTogglePause(server.id, 'Paused')}
            aria-label={`Pause ${server.name}`}
            className="inline-flex min-h-[32px] items-center rounded-lg border border-navy/15 bg-surface px-2 text-navy"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onRemove(server.id)}
          aria-label={`Remove ${server.name}`}
          className="inline-flex min-h-[32px] items-center rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2 text-coral-ink"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
