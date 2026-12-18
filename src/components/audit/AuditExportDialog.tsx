import { Download } from 'lucide-react';
import { exportAuditEventsToSanitizedCsv } from '@/services/audit.service';
import type { AuditEvent } from '@/types/audit.types';

export function AuditExportDialog({
  events,
  canExport,
  requireApprovalForBulkExports,
}: {
  events: ReadonlyArray<AuditEvent>;
  canExport: boolean;
  requireApprovalForBulkExports: boolean;
}): JSX.Element {
  const handleDownload = () => {
    const csv = exportAuditEventsToSanitizedCsv(events);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fleetvoice-audit-export-sanitized.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <strong className="block font-display text-base font-semibold text-navy">
        Sanitized Audit Export Configuration
      </strong>
      <p className="text-navy-muted">
        Generates formula-safe CSV exports (`=`, `+`, `-`, `@` neutralized with leading single
        quote) containing only redacted metadata for active workspace events ({events.length}{' '}
        record(s)).
      </p>

      {requireApprovalForBulkExports ? (
        <div className="rounded-xl border border-powder-deep/35 bg-powder-soft/30 p-3 text-navy">
          Governance policy marks bulk audit exports (&gt;500 rows) as requiring supervisor notice
          in production deployments.
        </div>
      ) : null}

      {canExport ? (
        <button
          type="button"
          onClick={handleDownload}
          className="btn-primary inline-flex items-center gap-1.5 text-xs"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download Sanitized CSV Preview ({events.length} Events)
        </button>
      ) : (
        <div role="status" className="font-semibold text-coral-ink">
          Export restricted — requires <code>audit.export</code> permission.
        </div>
      )}
    </section>
  );
}
