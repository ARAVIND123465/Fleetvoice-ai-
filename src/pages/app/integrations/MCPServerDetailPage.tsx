import { useState } from 'react';
import { ArrowLeft, Search, Wifi } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useMCPDiscovery } from '@/hooks/useMCPDiscovery';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { MCPPromptViewer } from '@/components/integrations/mcp/MCPPromptViewer';
import { MCPResourceViewer } from '@/components/integrations/mcp/MCPResourceViewer';
import { MCPToolRegistry } from '@/components/integrations/mcp/MCPToolRegistry';
import { MCPToolTestingPlayground } from '@/components/integrations/mcp/MCPToolTestingPlayground';

export default function MCPServerDetailPage(): JSX.Element {
  const { serverId } = useParams<{ serverId: string }>();
  const { server, discoverSimulatedTools, toggleToolPermission, testMcpServerConnection } =
    useMCPDiscovery(serverId);
  const [tab, setTab] = useState('tools');
  const [banner, setBanner] = useState<string | null>(null);

  if (!server) {
    return (
      <PageContainer>
        <EmptyState
          title="MCP server configuration not found"
          description="Select an existing MCP server inside the current workspace."
          action={
            <Link to="/app/integrations/mcp" className="btn-primary text-xs">
              Back to MCP Studio
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1380px] space-y-6">
      <PageHeader
        eyebrow={`${server.id} · ${server.transport} · ${server.authPreference}`}
        title={server.name}
        description={server.description}
        badgeLabel={server.status}
        badgeTone={server.status === 'Simulated connected' ? 'success' : 'powder'}
        actions={
          <>
            <Link
              to="/app/integrations/mcp"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              MCP Studio
            </Link>
            <button
              type="button"
              onClick={() => {
                const res = testMcpServerConnection(server.id);
                setBanner(`Simulated MCP handshake succeeded (${res.latencyMs}ms).`);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
            >
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              Test Handshake
            </button>
            <button
              type="button"
              onClick={() => {
                const disc = discoverSimulatedTools(server.id);
                setBanner(
                  `Discovered "${disc[0]?.name ?? 'tool'}" in Disabled state pending administrator review.`,
                );
              }}
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Discover Tools (Sim)
            </button>
          </>
        }
      />

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap gap-1">
          <TabsTrigger value="tools">Tools Registry ({server.tools.length})</TabsTrigger>
          <TabsTrigger value="playground">Tool Testing Playground</TabsTrigger>
          <TabsTrigger value="resources">Resources ({server.resources.length})</TabsTrigger>
          <TabsTrigger value="prompts">Prompts ({server.prompts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="tools" className="mt-4">
          <MCPToolRegistry
            tools={server.tools}
            onToggleTool={(tId) => toggleToolPermission(server.id, tId)}
          />
        </TabsContent>

        <TabsContent value="playground" className="mt-4">
          <MCPToolTestingPlayground initialServerId={server.id} />
        </TabsContent>

        <TabsContent value="resources" className="mt-4">
          <MCPResourceViewer resources={server.resources} />
        </TabsContent>

        <TabsContent value="prompts" className="mt-4">
          <MCPPromptViewer prompts={server.prompts} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
