import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMCPDiscovery } from '@/hooks/useMCPDiscovery';
import { useMcpStore } from '@/stores/mcp.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { MCPServerCard } from '@/components/integrations/mcp/MCPServerCard';

export default function MCPServersPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { workspaceServers, discoverSimulatedTools } = useMCPDiscovery();
  const updateMcpServerStatus = useMcpStore((s) => s.updateMcpServerStatus);
  const removeMcpServer = useMcpStore((s) => s.removeMcpServer);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <PageContainer className="max-w-[1400px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Model Context Protocol Studio`}
        title="MCP Connector Studio"
        description="Standardized AI tool, resource, and prompt interface configurations. Discovered tools default to disabled until explicitly reviewed; no live MCP connections or local processes run."
        badgeLabel="Simulated MCP Studio"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/integrations"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Integrations Hub
            </Link>
            <Link
              to="/app/integrations/mcp/create"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add MCP Server
            </Link>
          </>
        }
      />

      {notice ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {notice}
        </div>
      ) : null}

      {workspaceServers.length === 0 ? (
        <EmptyState
          title="No MCP servers configured in this workspace"
          description="Register a planned Streamable HTTP, stdio preview, or SSE MCP connector."
          action={
            <Link to="/app/integrations/mcp/create" className="btn-primary text-xs">
              Add MCP Server
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {workspaceServers.map((srv) => (
            <MCPServerCard
              key={srv.id}
              server={srv}
              onDiscoverTools={(sId) => {
                const discovered = discoverSimulatedTools(sId);
                if (discovered.length > 0) {
                  setNotice(
                    `Discovered "${discovered[0].name}" in Disabled state — open ${srv.name} to review & authorize.`,
                  );
                }
              }}
              onTogglePause={(sId, nextSt) => updateMcpServerStatus(sId, nextSt)}
              onRemove={(sId) => {
                removeMcpServer(sId);
                setNotice(`Removed MCP server configuration ${sId}.`);
              }}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
