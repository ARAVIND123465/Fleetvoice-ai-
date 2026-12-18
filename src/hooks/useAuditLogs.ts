import { useMemo } from 'react';
import { filterRecordsByAccessScope } from '@/services/permission.service';
import { useAuditStore } from '@/stores/audit.store';
import { usePermissions } from './usePermissions';

export function useAuditLogs() {
  const { activeWorkspace, currentScope, hasPermission } = usePermissions();
  const events = useAuditStore((s) => s.events);
  const reviewNotes = useAuditStore((s) => s.reviewNotes);
  const governanceSettings = useAuditStore((s) => s.governanceSettings);
  const filterPresets = useAuditStore((s) => s.filterPresets);

  // Strict workspace isolation + regional scope awareness
  const workspaceEvents = useMemo(() => {
    const byWs = events.filter((e) => e.workspaceId === activeWorkspace.id);
    return filterRecordsByAccessScope(byWs, currentScope, (e) => ({
      region: e.region,
      resourceId: e.targetEntityId,
    }));
  }, [events, activeWorkspace.id, currentScope]);

  const workspaceReviewNotes = useMemo(
    () => reviewNotes.filter((n) => n.workspaceId === activeWorkspace.id),
    [reviewNotes, activeWorkspace.id],
  );

  const activeGovernance = useMemo(
    () =>
      governanceSettings.find((g) => g.workspaceId === activeWorkspace.id) ?? governanceSettings[0],
    [governanceSettings, activeWorkspace.id],
  );

  const metrics = useMemo(() => {
    return {
      totalEvents: workspaceEvents.length,
      adminActions: workspaceEvents.filter((e) => e.eventCategory === 'Organization Administration')
        .length,
      operationalActions: workspaceEvents.filter(
        (e) =>
          e.eventCategory === 'Fleet Operations' ||
          e.eventCategory === 'Shipment Operations' ||
          e.eventCategory === 'Incident Management',
      ).length,
      voiceAgentActions: workspaceEvents.filter((e) => e.eventCategory === 'Voice AI').length,
      workflowExecutions: workspaceEvents.filter((e) => e.eventCategory === 'Workflow Automation')
        .length,
      securityEvents: workspaceEvents.filter(
        (e) => e.eventCategory === 'Security' || e.eventCategory === 'Authentication',
      ).length,
      failedOperations: workspaceEvents.filter((e) => e.outcome === 'Failed').length,
      deniedOperations: workspaceEvents.filter((e) => e.outcome === 'Denied').length,
      approvalDecisions: workspaceEvents.filter((e) => e.eventCategory === 'Approvals').length,
      eventsRequiringReview: workspaceEvents.filter((e) => e.requiresReview).length,
    };
  }, [workspaceEvents]);

  return {
    activeWorkspace,
    workspaceEvents,
    workspaceReviewNotes,
    activeGovernance,
    filterPresets,
    metrics,
    canViewAudit: hasPermission('audit.view'),
    canExportAudit: hasPermission('audit.export'),
    canViewSecurityEvents: hasPermission('audit.security.view'),
    canAddReviewNote: hasPermission('audit.review'),
    canManageGovernance: hasPermission('audit.governance.manage'),
  };
}
