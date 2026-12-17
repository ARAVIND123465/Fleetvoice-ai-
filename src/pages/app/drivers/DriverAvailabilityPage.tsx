import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { AvailabilityCalendar } from '@/components/drivers/availability/AvailabilityCalendar';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function DriverAvailabilityPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allDrivers = useDriversStore((s) => s.drivers);
  const updateDriverAvailability = useDriversStore((s) => s.updateDriverAvailability);
  const addSchedulePeriod = useDriversStore((s) => s.addSchedulePeriod);
  const removeSchedulePeriod = useDriversStore((s) => s.removeSchedulePeriod);

  const wsDrivers = useMemo(
    () => allDrivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [allDrivers, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Shift & Leave Windows`}
        title="Driver Availability Management"
        description="Configure simulated driver shift states, leave periods, and rest intervals across your regional fleet roster."
        badgeLabel="Simulated Availability"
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

      <AvailabilityCalendar
        drivers={wsDrivers}
        onUpdateAvailability={(id, av) => updateDriverAvailability(id, av, actorName)}
        onAddSchedulePeriod={(id, period) => addSchedulePeriod(id, period, actorName)}
        onRemoveSchedulePeriod={removeSchedulePeriod}
      />
    </PageContainer>
  );
}
