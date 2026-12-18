import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import type { MCPTool } from '@/types/mcp.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface MCPToolRegistryProps {
  tools: ReadonlyArray<MCPTool>;
  onToggleTool: (toolId: string) => void;
}

export function MCPToolRegistry({ tools, onToggleTool }: MCPToolRegistryProps): JSX.Element {
  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-xl border border-navy/15 bg-powder-soft/35 p-3 text-navy">
        <strong>Least-Privilege Tool Discovery Policy:</strong> Tool descriptions from external MCP
        servers are untrusted metadata. Newly discovered capabilities default to{' '}
        <strong>Disabled</strong> until explicitly reviewed and authorized by an administrator.
      </div>

      {tools.map((tool) => (
        <article
          key={tool.id}
          className={`fv-card space-y-2.5 p-4 ${
            !tool.reviewedByHuman ? 'border-coral-deep/35 bg-coral-soft/20' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="font-mono text-sm font-bold text-navy">{tool.name}</strong>
              <StatusBadge
                tone={
                  tool.riskClassification.startsWith('High')
                    ? 'coral'
                    : tool.riskClassification.startsWith('Medium')
                      ? 'powder'
                      : 'success'
                }
              >
                {tool.riskClassification}
              </StatusBadge>
              {tool.requiresApproval ? (
                <span className="inline-flex items-center gap-1 rounded bg-coral-soft px-2 py-0.5 text-[10px] font-bold text-coral-ink">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Human Approval Required
                </span>
              ) : null}
              {!tool.reviewedByHuman ? (
                <span className="inline-flex items-center gap-1 rounded bg-coral-soft px-2 py-0.5 text-[10px] font-bold text-coral-ink">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Unreviewed Discovery
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded bg-success-soft px-2 py-0.5 text-[10px] font-bold text-success">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Reviewed
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onToggleTool(tool.id)}
              className={`rounded-xl px-3 py-1.5 font-semibold ${
                tool.enabled
                  ? 'bg-navy text-frost hover:bg-navy-mid'
                  : 'border border-navy/20 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {tool.enabled ? 'Enabled (Click to Disable)' : 'Disabled (Review & Enable)'}
            </button>
          </div>

          <p className="text-navy-muted">{tool.description}</p>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <div className="rounded-xl border border-navy/10 bg-frost/70 p-2.5">
              <strong className="block text-[10px] uppercase text-navy-muted">Input Schema</strong>
              <pre className="mt-1 overflow-auto font-mono text-[10px] text-navy">
                {tool.inputSchemaJson}
              </pre>
            </div>
            <div className="rounded-xl border border-navy/10 bg-frost/70 p-2.5">
              <strong className="block text-[10px] uppercase text-navy-muted">
                Expected Output Schema
              </strong>
              <pre className="mt-1 overflow-auto font-mono text-[10px] text-navy">
                {tool.expectedOutputSchemaJson}
              </pre>
            </div>
          </div>

          <p className="text-[11px] text-navy-muted">
            Required Permissions:{' '}
            <span className="font-mono text-navy">{tool.permissionRequirements.join(', ')}</span>
          </p>
        </article>
      ))}
    </div>
  );
}
