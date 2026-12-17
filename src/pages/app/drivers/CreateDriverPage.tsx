import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { DriverForm } from '@/components/drivers/management/DriverForm';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function CreateDriverPage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const drivers = useDriversStore((s) => s.drivers);
  const addDriver = useDriversStore((s) => s.addDriver);

  const wsDrivers = drivers.filter((d) => d.workspaceId === activeWorkspace.id);

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Driver Roster`}
        title="Add Simulated Driver"
        description="Register a fictional driver profile with voice language preferences and demonstration license metadata."
        badgeLabel="Simulated Creation"
        badgeTone="powder"
        actions={
          <Link
            to="/app/drivers"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Drivers
          </Link>
        }
      />

      <DriverForm
        mode="create"
        existingDrivers={wsDrivers}
        onSubmitValues={(values) => {
          const created = addDriver(activeWorkspace.id, values, actorName);
          navigate(`/app/drivers/${created.id}`);
        }}
      />
    </PageContainer>
  );
}
