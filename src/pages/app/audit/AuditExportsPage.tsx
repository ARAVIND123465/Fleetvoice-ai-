import { useMemo, useState } from 'react';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditExportDialog } from '@/components/audit/AuditExportDialog';
import { AuditFilterBar } from '@/components/audit/AuditFilterBar';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { useAuditStore } from '@/stores/audit.store';
import type {
  AuditEventCategory,
  AuditEventOutcome,
  AuditFilterPreset,
  AuditSeverity,
} from '@/types/audit.types';

export default function AuditExportsPage(): JSX.Element {
  const { activeWorkspace, workspaceEvents, filterPresets, activeGovernance, canExportAudit } =
    useAuditLogs();
  const saveFilterPreset = useAuditStore((s) => s.saveFilterPreset);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | AuditEventCategory>('All');
  const [outcome, setOutcome] = useState<'All' | AuditEventOutcome>('All');
  const [severity, setSeverity] = useState<'All' | AuditSeverity>('All');

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspaceEvents.filter((ev) => {
      if (category !== 'All' && ev.eventCategory !== category) return false;
      if (outcome !== 'All' && ev.outcome !== outcome) return false;
      if (severity !== 'All' && ev.severity !== severity) return false;
      if (!q) return true;
      return (
        ev.id.toLowerCase().includes(q) ||
        ev.actorDisplayName.toLowerCase().includes(q) ||
        ev.actionType.toLowerCase().includes(q) ||
        ev.targetEntityId.toLowerCase().includes(q)
      );
    });
  }, [workspaceEvents, search, category, outcome, severity]);

  const handleApplyPreset = (preset: AuditFilterPreset) => {
    setCategory(preset.category);
    setOutcome(preset.outcome);
    setSeverity(preset.severity);
    setSearch(preset.search);
  };

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Audit Exports" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Sanitized Audit Exports"
          title="Export Audit Records"
          description={`Filter and export redacted audit metadata with spreadsheet formula-injection neutralization for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated · Formula-Safe CSV"
          badgeTone="powder"
        />
        <AuditSubNav />

        <AuditFilterBar
          search={search}
          onSearchChange={setSearch}
          category={category}
          onCategoryChange={setCategory}
          outcome={outcome}
          onOutcomeChange={setOutcome}
          severity={severity}
          onSeverityChange={setSeverity}
          presets={filterPresets}
          onApplyPreset={handleApplyPreset}
          onSavePreset={() =>
            saveFilterPreset({
              name: `${category} (${outcome})`,
              category,
              outcome,
              severity,
              search,
            })
          }
          onReset={() => {
            setSearch('');
            setCategory('All');
            setOutcome('All');
            setSeverity('All');
          }}
        />

        <AuditExportDialog
          events={filteredEvents}
          canExport={canExportAudit}
          requireApprovalForBulkExports={activeGovernance.requireApprovalForBulkExports}
        />
      </div>
    </PermissionGuard>
  );
}
