import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { DocumentManagementTable } from '@/components/fleet/documents/DocumentManagementTable';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function FleetDocumentsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allDocs = useFleetStore((s) => s.documents);
  const reminderDaysPreference = useFleetStore((s) => s.reminderDaysPreference);
  const setReminderDaysPreference = useFleetStore((s) => s.setReminderDaysPreference);
  const updateVehicleDocumentMetadata = useFleetStore((s) => s.updateVehicleDocumentMetadata);

  const wsDocs = useMemo(
    () => allDocs.filter((d) => d.workspaceId === activeWorkspace.id),
    [allDocs, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Document Metadata`}
        title="Fleet Document Metadata"
        description="Track simulated expiry dates for registration, insurance, fitness certificates, permits, and pollution certificates. Never uploads or verifies real legal files."
        badgeLabel="Simulated Metadata"
        badgeTone="powder"
        actions={
          <Link
            to="/app/fleet"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Fleet Directory
          </Link>
        }
      />

      <DocumentManagementTable
        documents={wsDocs}
        reminderDaysPreference={reminderDaysPreference}
        onReminderDaysChange={setReminderDaysPreference}
        onUpdateDocument={(id, updates) => updateVehicleDocumentMetadata(id, updates, actorName)}
      />
    </PageContainer>
  );
}
