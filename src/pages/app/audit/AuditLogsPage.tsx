import { useMemo, useState } from 'react';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditCorrelationViewer } from '@/components/audit/AuditCorrelationViewer';
import { AuditDashboard } from '@/components/audit/AuditDashboard';
import { AuditEventTable } from '@/components/audit/AuditEventTable';
import { AuditFilterBar } from '@/components/audit/AuditFilterBar';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { useAuditStore } from '@/stores/audit.store';
import type {
  AuditEventCategory,
  AuditEventOutcome,
  AuditFilterPreset,
  AuditSeverity,
} from '@/types/audit.types';

export default function AuditLogsPage(): JSX.Element {
  const { workspaceEvents, filterPresets, canExportAudit } = useAuditLogs();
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
        ev.targetEntityType.toLowerCase().includes(q) ||
        ev.targetEntityId.toLowerCase().includes(q) ||
        ev.correlationId.toLowerCase().includes(q) ||
        ev.updatedValueSummary.toLowerCase().includes(q)
      );
    });
  }, [workspaceEvents, search, category, outcome, severity]);

  const primaryCorrelationId = useMemo(() => {
    const preferred = workspaceEvents.find((e) => e.correlationId === 'CORR-KA01-904');
    if (preferred?.correlationId) return preferred.correlationId;
    return workspaceEvents.find((e) => Boolean(e.correlationId))?.correlationId ?? null;
  }, [workspaceEvents]);

  const handleApplyPreset = (preset: AuditFilterPreset) => {
    setCategory(preset.category);
    setOutcome(preset.outcome);
    setSeverity(preset.severity);
    setSearch(preset.search);
  };

  const handleSavePreset = () => {
    saveFilterPreset({
      name: category === 'All' ? `Custom (${outcome}/${severity})` : `${category} (${outcome})`,
      category,
      outcome,
      severity,
      search,
    });
  };

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setOutcome('All');
    setSeverity('All');
  };

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Audit Logs and Governance" />}
    >
      <div className="space-y-6">
        <AuditSubNav />
        <AuditDashboard />

        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-navy">
            Append-Only Audit Event Explorer
          </h2>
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
            onSavePreset={handleSavePreset}
            onReset={handleReset}
          />
          <AuditEventTable events={filteredEvents} canExport={canExportAudit} />
        </section>

        {primaryCorrelationId ? (
          <AuditCorrelationViewer
            allWorkspaceEvents={workspaceEvents}
            correlationId={primaryCorrelationId}
          />
        ) : null}
      </div>
    </PermissionGuard>
  );
}
