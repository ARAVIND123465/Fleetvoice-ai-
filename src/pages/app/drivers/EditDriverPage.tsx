import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { DriverForm } from '@/components/drivers/management/DriverForm';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function EditDriverPage(): JSX.Element {
  const { driverId } = useParams<{ driverId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const drivers = useDriversStore((s) => s.drivers);
  const updateDriver = useDriversStore((s) => s.updateDriver);

  const driver = drivers.find((d) => d.id === driverId && d.workspaceId === activeWorkspace.id);

  if (!driver) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated driver not found"
          description="The requested driver ID does not exist in the active workspace."
          action={
            <Link to="/app/drivers" className="btn-primary text-xs">
              Back to Drivers
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`Edit Driver · ${driver.driverCode}`}
        title={`Edit ${driver.fullName}`}
        description="Update simulated spoken language preferences, home depot, or demonstration license metadata."
        badgeLabel="Simulated Edit"
        badgeTone="powder"
        actions={
          <Link
            to={`/app/drivers/${driver.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel &amp; View Profile
          </Link>
        }
      />

      <DriverForm
        mode="edit"
        initialDriver={driver}
        existingDrivers={drivers.filter((d) => d.workspaceId === activeWorkspace.id)}
        onSubmitValues={(values) => {
          updateDriver(driver.id, values, actorName);
          navigate(`/app/drivers/${driver.id}`);
        }}
      />
    </PageContainer>
  );
}
