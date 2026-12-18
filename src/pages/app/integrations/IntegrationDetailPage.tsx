import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { INTEGRATION_CATALOG } from '@/data/integrations.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AuthenticationPreview } from '@/components/integrations/authentication/AuthenticationPreview';
import { IntegrationSetupWizard } from '@/components/integrations/connections/IntegrationSetupWizard';

export default function IntegrationDetailPage(): JSX.Element {
  const { connectorId } = useParams<{ connectorId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const createConnectionFromWizard = useIntegrationsStore((s) => s.createConnectionFromWizard);
  const [tab, setTab] = useState('overview');

  const integration = INTEGRATION_CATALOG.find((i) => i.id === connectorId);

  if (!integration) {
    return (
      <PageContainer>
        <EmptyState
          title="Catalog connector not found"
          description="Select an integration from the Enterprise Marketplace directory."
          action={
            <Link to="/app/integrations/marketplace" className="btn-primary text-xs">
              Browse Marketplace
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${integration.id} · ${integration.category} · ${integration.defaultAuthMethod}`}
        title={integration.name}
        description={integration.description}
        badgeLabel={`${integration.availability} · Non-Certified Preview`}
        badgeTone={integration.availability === 'Simulated Ready' ? 'success' : 'powder'}
        actions={
          <>
            <Link
              to="/app/integrations/marketplace"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Marketplace
            </Link>
            <button
              type="button"
              onClick={() => setTab('configure')}
              className="btn-primary text-xs"
            >
              Launch Setup Wizard
            </button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap gap-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="configure">Configuration Wizard</TabsTrigger>
          <TabsTrigger value="actions">Available Actions</TabsTrigger>
          <TabsTrigger value="mapping">Sample Schema</TabsTrigger>
          <TabsTrigger value="docs">Documentation (Demo)</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4 text-xs">
          <div className="fv-card space-y-3 p-5">
            <strong className="font-display text-base font-semibold text-navy">
              Capabilities &amp; Limitations
            </strong>
            <div className="flex flex-wrap gap-1.5">
              {integration.supportedCapabilities.map((cap) => (
                <StatusBadge key={cap} tone="powder">
                  {cap}
                </StatusBadge>
              ))}
            </div>
            <p className="text-navy-muted">{integration.limitationsNote}</p>
          </div>
          <AuthenticationPreview
            method={integration.defaultAuthMethod}
            scopes={integration.requiredScopes.map((s) => s.key)}
          />
        </TabsContent>

        <TabsContent value="configure" className="mt-4">
          <IntegrationSetupWizard
            initialIntegration={integration}
            onCompleteWizard={(vals) => {
              const created = createConnectionFromWizard(activeWorkspace.id, vals, actorName);
              navigate(`/app/integrations/connections/${created.id}`);
            }}
          />
        </TabsContent>

        <TabsContent value="actions" className="mt-4">
          <div className="fv-card space-y-3 p-5 text-xs">
            <strong className="font-display text-base font-semibold text-navy">
              Planned Operations &amp; Mock Business Tools
            </strong>
            <ul className="list-disc space-y-1 pl-5 text-navy">
              {integration.plannedActions.map((act) => (
                <li key={act}>{act}</li>
              ))}
            </ul>
            <p className="text-navy-muted">
              Mapped mock tools: {integration.supportedMockTools.join(', ')}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="mapping" className="mt-4">
          <div className="fv-card space-y-2 p-5 text-xs">
            <strong className="font-display text-base font-semibold text-navy">
              Demonstration Data Structure
            </strong>
            <pre className="overflow-auto rounded-xl border border-navy/10 bg-navy p-4 font-mono text-[11px] text-frost">
              {integration.sampleSchemaJson}
            </pre>
          </div>
        </TabsContent>

        <TabsContent value="docs" className="mt-4">
          <div className="fv-card space-y-2 p-5 text-xs">
            <strong className="font-display text-base font-semibold text-navy">
              Setup Guide (Demonstration Reference Only)
            </strong>
            <p className="text-navy-muted">
              1. Configure workspace scope and authentication reference using the wizard.
              <br />
              2. Map incoming external field keys to canonical FleetVoice Shipment/Vehicle/Driver
              attributes safely.
              <br />
              3. Keep human approval mandatory before enabling write actions inside Workflows or
              Voice Agents.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
