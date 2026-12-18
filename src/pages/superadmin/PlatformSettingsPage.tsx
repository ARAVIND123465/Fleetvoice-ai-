import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { PlatformSettingsPanel } from '@/components/superadmin/PlatformSettingsPanel';

export default function PlatformSettingsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.settings.manage" areaName="Platform Global Settings">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Portal Preferences"
          title="Platform Global Settings"
          description="Configure internal operator safeguards, suspension reason enforcement, and simulated telemetry banners."
          badgeLabel="Simulated Operator Config"
          badgeTone="powder"
        />
        <PlatformSettingsPanel />
      </div>
    </PlatformGuard>
  );
}
