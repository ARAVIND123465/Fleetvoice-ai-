import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { IntegrationLogTable } from '@/components/integrations/logs/IntegrationLogTable';

export default function IntegrationLogsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allLogs = useIntegrationsStore((s) => s.logs);

  const wsLogs = useMemo(
    () => allLogs.filter((l) => l.workspaceId === activeWorkspace.id),
    [allLogs, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1400px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Debugging & Audit`}
        title="Integration Activity Logs"
        description="Inspect sanitized REST, webhook, health check, and sync execution records with sensitive fields redacted and formula-safe CSV export."
        badgeLabel={`${wsLogs.length} Sanitized Records`}
        badgeTone="powder"
        actions={
          <Link
            to="/app/integrations"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Integrations Hub
          </Link>
        }
      />

      <IntegrationLogTable logs={wsLogs} />
    </PageContainer>
  );
}
