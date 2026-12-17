import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { DocumentManagementTable } from '@/components/fleet/documents/DocumentManagementTable';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function DriverDocumentsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allDocs = useDriversStore((s) => s.documents);
  const reminderDaysPreference = useDriversStore((s) => s.reminderDaysPreference);
  const setReminderDaysPreference = useDriversStore((s) => s.setReminderDaysPreference);
  const updateDriverDocumentMetadata = useDriversStore((s) => s.updateDriverDocumentMetadata);

  const wsDocs = useMemo(
    () => allDocs.filter((d) => d.workspaceId === activeWorkspace.id),
    [allDocs, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Driver Credentials`}
        title="Driver Document Metadata"
        description="Manage simulated driving license expiry dates, training certificates, and employment placeholders. No real IDs, Aadhaar numbers, or documents are stored."
        badgeLabel="Simulated Metadata"
        badgeTone="powder"
        actions={
          <Link
            to="/app/drivers"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Driver Directory
          </Link>
        }
      />

      <DocumentManagementTable
        documents={wsDocs}
        reminderDaysPreference={reminderDaysPreference}
        onReminderDaysChange={setReminderDaysPreference}
        onUpdateDocument={(id, updates) => updateDriverDocumentMetadata(id, updates, actorName)}
      />
    </PageContainer>
  );
}
