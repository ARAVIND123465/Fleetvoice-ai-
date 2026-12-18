import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { IntegrationAuditInspector } from '@/components/audit/IntegrationAuditInspector';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';

export default function IntegrationAuditPage(): JSX.Element {
  const { activeWorkspace } = useAuditLogs();

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Integration & MCP Audit" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Connector Governance"
          title="Integrations & MCP Audit Trail"
          description={`Inspect redacted REST connector dispatches and simulated MCP tool invocations for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated · Redacted Payloads"
          badgeTone="powder"
        />
        <AuditSubNav />
        <IntegrationAuditInspector workspaceId={activeWorkspace.id} />
      </div>
    </PermissionGuard>
  );
}
