import { Link } from 'react-router-dom';
import { usePermissions, useWorkspaceSettings } from '@/hooks';
import { useSettingsStore } from '@/stores/settings.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';
import { NotificationPreferenceForm } from '@/components/settings/notifications/NotificationPreferenceForm';

export default function NotificationSettingsPage(): JSX.Element {
  const { activeWorkspace, sessionUser, hasPermission } = usePermissions();
  const { workspaceNotificationPrefs } = useWorkspaceSettings();
  const updateNotificationChannel = useSettingsStore((s) => s.updateNotificationChannel);

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Alert Routing`}
          title="Organization Notification Preferences"
          description="Configure simulated delivery preferences across In-App, Email, SMS, and WhatsApp channels while keeping mandatory operational incident alerts locked on."
          badgeLabel="Connected to Notification Center"
          badgeTone="powder"
          actions={
            <Link
              to="/app/notifications"
              className="inline-flex min-h-[36px] items-center rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Open Notification Center →
            </Link>
          }
        />

        <NotificationPreferenceForm
          preferences={workspaceNotificationPrefs}
          canEdit={hasPermission('organization.update') || hasPermission('team.view')}
          onToggleChannel={(prefId, channel, nextVal) =>
            updateNotificationChannel(prefId, channel, nextVal, sessionUser.fullName)
          }
        />
      </SettingsNavLayout>
    </PageContainer>
  );
}
