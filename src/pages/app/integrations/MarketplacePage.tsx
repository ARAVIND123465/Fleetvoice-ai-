import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { IntegrationMarketplace } from '@/components/integrations/marketplace/IntegrationMarketplace';

export default function MarketplacePage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Planned & Simulated Catalog`}
        title="Enterprise Integration Marketplace"
        description="Explore TMS, Fleet, GPS, ERP, CRM, Communication, Storage, Voice AI, LLM, REST API, Webhook, and MCP connectors."
        badgeLabel="Simulation Catalog"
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
              to="/app/integrations/connected"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              Connected Apps
            </Link>
          </>
        }
      />

      <IntegrationMarketplace />
    </PageContainer>
  );
}
