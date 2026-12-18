import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useMcpStore } from '@/stores/mcp.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { MCPServerSetupWizard } from '@/components/integrations/mcp/MCPServerSetupWizard';

export default function CreateMCPServerPage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const createMcpServer = useMcpStore((s) => s.createMcpServer);

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Planned MCP Onboarding`}
        title="Add MCP Server Configuration"
        description="Configure planned Streamable HTTP, stdio preview, or SSE MCP bridge metadata without executing processes or remote connections."
        badgeLabel="Simulation Preview"
        badgeTone="powder"
        actions={
          <Link
            to="/app/integrations/mcp"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            MCP Studio
          </Link>
        }
      />

      <MCPServerSetupWizard
        onCreateServer={(vals) => {
          const created = createMcpServer(activeWorkspace.id, vals);
          navigate(`/app/integrations/mcp/${created.id}`);
        }}
      />
    </PageContainer>
  );
}
