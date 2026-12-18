import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { WorkflowAuditInspector } from '@/components/audit/WorkflowAuditInspector';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';

export default function WorkflowAuditPage(): JSX.Element {
  const { activeWorkspace } = useAuditLogs();

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Workflow Execution Audit" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Workflow Governance"
          title="Workflow Automation Audit Trail"
          description={`Trace simulated workflow executions, retries, approval pauses, and failure nodes for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated Execution Trail"
          badgeTone="powder"
        />
        <AuditSubNav />
        <WorkflowAuditInspector workspaceId={activeWorkspace.id} />
      </div>
    </PermissionGuard>
  );
}
