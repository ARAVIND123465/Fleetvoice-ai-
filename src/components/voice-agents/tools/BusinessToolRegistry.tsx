import { useMemo, useState } from 'react';
import { ExternalLink, Lock, Search, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BUSINESS_TOOLS_REGISTRY } from '@/data/businessTools.mock';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { BusinessTool, BusinessToolCategory, BusinessToolId } from '@/types/agentTool.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';
import { ToolConfigurationDrawer } from './ToolConfigurationDrawer';

const TOOL_CATEGORIES: ReadonlyArray<'All' | BusinessToolCategory> = [
  'All',
  'Verification & Lookup',
  'Incident Management',
  'Dispatch & Notifications',
  'Approvals & Recovery',
  'Knowledge & Policy Retrieval',
];

interface BusinessToolRegistryProps {
  enabledToolIds: ReadonlyArray<BusinessToolId>;
  onToggleTool: (toolId: BusinessToolId) => void;
}

export function BusinessToolRegistry({
  enabledToolIds,
  onToggleTool,
}: BusinessToolRegistryProps): JSX.Element {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const allConnections = useIntegrationsStore((s) => s.connections);
  const wsConnectedCount = useMemo(
    () =>
      allConnections.filter(
        (c) => c.workspaceId === activeWorkspaceId && c.status !== 'Simulated disconnected',
      ).length,
    [allConnections, activeWorkspaceId],
  );
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | BusinessToolCategory>('All');
  const [inspectedTool, setInspectedTool] = useState<BusinessTool | null>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUSINESS_TOOLS_REGISTRY.filter((tool) => {
      if (categoryFilter !== 'All' && tool.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.displayName.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q)
      );
    });
  }, [query, categoryFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-navy" aria-hidden="true" />
          <strong className="text-sm font-bold text-navy">
            Simulated Business Tool Registry ({enabledToolIds.length} /{' '}
            {BUSINESS_TOOLS_REGISTRY.length} Enabled)
          </strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/integrations"
            className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
          >
            {wsConnectedCount} Integration Connectors
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            to="/app/integrations/mcp"
            className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
          >
            MCP Studio
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          <StatusBadge tone="powder">No External API Execution</StatusBadge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search business tools"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools by name (e.g. verify_driver, create_incident)…"
            className="min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost pl-8 pr-3 text-xs text-navy"
          />
        </div>

        <select
          aria-label="Filter tools by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | BusinessToolCategory)}
          className="min-h-[38px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          {TOOL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filteredTools.map((tool) => {
          const enabled = enabledToolIds.includes(tool.id);
          return (
            <div
              key={tool.id}
              className={cn(
                'flex flex-col justify-between gap-3 rounded-2xl border p-3.5 text-xs transition-colors',
                enabled ? 'border-navy bg-powder-soft/45' : 'border-navy/15 bg-frost/60',
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-bold text-navy">
                      {tool.name}
                    </code>
                    <div className="mt-1 font-bold text-navy">{tool.displayName}</div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-navy">
                    <input
                      type="checkbox"
                      aria-label={`Enable tool ${tool.name}`}
                      checked={enabled}
                      onChange={() => onToggleTool(tool.id)}
                      className="h-4 w-4 accent-coral"
                    />
                    <span className="text-[11px]">{enabled ? 'On' : 'Off'}</span>
                  </label>
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-navy-muted">
                  {tool.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-navy-muted">{tool.category}</span>
                  {tool.requiresApproval ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-coral-soft px-2 py-0.5 text-[10px] font-bold text-coral-ink">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      Approval Req
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setInspectedTool(tool)}
                  className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-bold text-navy hover:bg-powder-soft"
                >
                  Schema &amp; Test
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ToolConfigurationDrawer
        tool={inspectedTool}
        enabled={inspectedTool ? enabledToolIds.includes(inspectedTool.id) : false}
        onToggleEnable={onToggleTool}
        onClose={() => setInspectedTool(null)}
      />
    </div>
  );
}
