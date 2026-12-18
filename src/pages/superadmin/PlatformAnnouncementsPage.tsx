import { PageHeader } from '@/components/shared/PageHeader';
import { AnnouncementPublisher } from '@/components/superadmin/AnnouncementPublisher';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformAnnouncementsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.announcements.manage" areaName="Workspace Announcements">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Tenant Communications"
          title="Platform Announcements & Notices"
          description="Publish planned maintenance notices and feature updates directly into matching customer notification centers."
          badgeLabel="Notification Store Connected"
          badgeTone="powder"
        />
        <AnnouncementPublisher />
      </div>
    </PlatformGuard>
  );
}
