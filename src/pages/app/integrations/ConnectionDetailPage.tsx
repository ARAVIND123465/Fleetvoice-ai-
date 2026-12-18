import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useIntegrationConnection } from '@/hooks/useIntegrationConnection';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { AuthenticationPreview } from '@/components/integrations/authentication/AuthenticationPreview';
import { ConnectionHealthPanel } from '@/components/integrations/health/ConnectionHealthPanel';
import { IntegrationLogTable } from '@/components/integrations/logs/IntegrationLogTable';
import { DataMappingEditor } from '@/components/integrations/mapping/DataMappingEditor';
import { ToolPermissionEditor } from '@/components/integrations/permissions/ToolPermissionEditor';
import { SynchronizationSettings } from '@/components/integrations/synchronization/SynchronizationSettings';

export default function ConnectionDetailPage(): JSX.Element {
  const { connectionId } = useParams<{ connectionId: string }>();
  const location = useLocation();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { connection, testConnectionHealth } = useIntegrationConnection(connectionId);

  const allSyncJobs = useIntegrationsStore((s) => s.syncJobs);
  const allLogs = useIntegrationsStore((s) => s.logs);
  const updateConnectionSettings = useIntegrationsStore((s) => s.updateConnectionSettings);
  const addDataMapping = useIntegrationsStore((s) => s.addDataMapping);
  const removeDataMapping = useIntegrationsStore((s) => s.removeDataMapping);
  const updateSyncConfig = useIntegrationsStore((s) => s.updateSyncConfig);
  const runSyncPreview = useIntegrationsStore((s) => s.runSyncPreview);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const [tab, setTab] = useState(
    location.pathname.endsWith('/settings') ? 'permissions' : 'health',
  );

  const connSyncJobs = useMemo(
    () => (connection ? allSyncJobs.filter((j) => j.connectionId === connection.id) : []),
    [allSyncJobs, connection],
  );
  const connLogs = useMemo(
    () => (connection ? allLogs.filter((l) => l.connectionId === connection.id) : []),
    [allLogs, connection],
  );
  const wsAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );

  if (!connection) {
    return (
      <PageContainer>
        <EmptyState
          title="Connection not found"
          description="Select an active workspace connection from Connected Applications."
          action={
            <Link to="/app/integrations/connected" className="btn-primary text-xs">
              Back to Connected Apps
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1380px] space-y-6">
      <PageHeader
        eyebrow={`${connection.id} · ${connection.integrationName} · ${connection.environment}`}
        title={connection.connectionName}
        description={`Owner: ${connection.owner} · Category: ${connection.category} · Bounded retries: ${connection.maxRetries}`}
        badgeLabel={connection.status}
        badgeTone={connection.status === 'Simulated connected' ? 'success' : 'powder'}
        actions={
          <Link
            to="/app/integrations/connected"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Connected Apps
          </Link>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap gap-1">
          <TabsTrigger value="health">Connection Health</TabsTrigger>
          <TabsTrigger value="mapping">Data Mapping ({connection.dataMappings.length})</TabsTrigger>
          <TabsTrigger value="sync">Synchronization</TabsTrigger>
          <TabsTrigger value="permissions">Permissions &amp; Agents</TabsTrigger>
          <TabsTrigger value="auth">Authentication Preview</TabsTrigger>
          <TabsTrigger value="logs">Activity Logs ({connLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="health" className="mt-4">
          <ConnectionHealthPanel
            connection={connection}
            onRunHealthCheck={(id) => testConnectionHealth(id)}
          />
        </TabsContent>

        <TabsContent value="mapping" className="mt-4">
          <DataMappingEditor
            mappings={connection.dataMappings}
            onAddMapping={(row) => addDataMapping(connection.id, row)}
            onRemoveMapping={(mId) => removeDataMapping(connection.id, mId)}
          />
        </TabsContent>

        <TabsContent value="sync" className="mt-4">
          <SynchronizationSettings
            config={connection.syncConfig}
            syncJobs={connSyncJobs}
            onSaveConfig={(cfg) => updateSyncConfig(connection.id, cfg)}
            onRunSyncPreview={() => runSyncPreview(connection.id)}
          />
        </TabsContent>

        <TabsContent value="permissions" className="mt-4">
          <ToolPermissionEditor
            connection={connection}
            availableAgents={wsAgents}
            onUpdatePermissions={(patch) => updateConnectionSettings(connection.id, patch)}
          />
        </TabsContent>

        <TabsContent value="auth" className="mt-4">
          <AuthenticationPreview
            method={connection.authConfig.method}
            placeholderMask={connection.authConfig.placeholderMask}
            rotationIntervalDays={connection.authConfig.rotationIntervalDays}
            authorizationStatus={connection.authConfig.authorizationStatus}
            scopes={connection.authConfig.oauthScopes}
          />
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <IntegrationLogTable logs={connLogs} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
