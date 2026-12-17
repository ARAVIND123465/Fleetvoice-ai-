import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BulkImportWizard } from '@/components/shipments/import/BulkImportWizard';

export default function ShipmentImportPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allShipments = useShipmentsStore((s) => s.shipments);
  const importValidatedRows = useShipmentsStore((s) => s.importValidatedRows);

  const wsShipments = useMemo(
    () => allShipments.filter((s) => s.workspaceId === activeWorkspace.id),
    [allShipments, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Client-Side CSV Import`}
        title="Bulk Shipment Import"
        description="Validate, map columns, catch duplicates, and preview simulated shipment batches locally in your browser without uploading files externally."
        badgeLabel="Local Browser Import"
        badgeTone="powder"
        actions={
          <Link
            to="/app/shipments"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Shipments
          </Link>
        }
      />

      <BulkImportWizard
        existingShipments={wsShipments}
        onConfirmImport={(rows) => importValidatedRows(activeWorkspace.id, rows, actorName)}
      />
    </PageContainer>
  );
}
