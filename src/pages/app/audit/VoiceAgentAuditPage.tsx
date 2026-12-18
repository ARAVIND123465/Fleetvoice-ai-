import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AgentAuditInspector } from '@/components/audit/AgentAuditInspector';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';

export default function VoiceAgentAuditPage(): JSX.Element {
  const { activeWorkspace, workspaceEvents } = useAuditLogs();

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Voice Agent Tool Audit" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Voice AI Governance"
          title="Voice Agent Activity & Tool Audit"
          description={`Inspect simulated voice agent actions, business tool parameters, approval gates, and confidence indicators for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated AI Decisions"
          badgeTone="powder"
        />
        <AuditSubNav />
        <AgentAuditInspector events={workspaceEvents} />
      </div>
    </PermissionGuard>
  );
}
