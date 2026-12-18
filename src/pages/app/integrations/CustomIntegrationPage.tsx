import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAPISimulation } from '@/hooks/useAPISimulation';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { APIConnectorBuilder } from '@/components/integrations/api/APIConnectorBuilder';

export default function CustomIntegrationPage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const { workspaceConnectors, createCustomApiConnector } = useAPISimulation();
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  return (
    <PageContainer className="max-w-[1200px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · REST Definition Builder`}
        title="Custom REST API Connector"
        description="Author bespoke logistics REST endpoint contracts tested strictly against local predefined JSON fixtures."
        badgeLabel="No Live HTTP Calls"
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
              to="/app/integrations/api"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              Open API Playground
            </Link>
          </>
        }
      />

      {createdBanner ? (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-success/30 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {createdBanner}
          </span>
          <button
            type="button"
            onClick={() => navigate('/app/integrations/api')}
            className="underline hover:text-navy"
          >
            Test in Playground →
          </button>
        </div>
      ) : null}

      <APIConnectorBuilder
        onCreateConnector={(vals) => {
          const created = createCustomApiConnector(activeWorkspace.id, vals, actorName);
          setCreatedBanner(`Created custom API connector "${created.name}" (${created.id}).`);
        }}
      />

      <section className="fv-card space-y-2 p-5 text-xs">
        <strong className="font-display text-base font-semibold text-navy">
          Registered Custom REST Definitions ({workspaceConnectors.length})
        </strong>
        <ul className="space-y-2">
          {workspaceConnectors.map((c) => (
            <li key={c.id} className="rounded-xl border border-navy/10 bg-frost/65 p-3">
              <strong className="text-navy">{c.name}</strong>{' '}
              <span className="font-mono text-[11px] text-navy-muted">
                ({c.baseUrlPlaceholder}) · Auth: {c.authMethod}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </PageContainer>
  );
}
