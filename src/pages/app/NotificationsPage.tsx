import { useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { useNotificationsStore } from '@/stores/notifications.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { NotificationCategory } from '@/types/notification.types';
import { NotificationItem } from '@/components/app-shell/NotificationItem';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

const CATEGORIES: ReadonlyArray<NotificationCategory> = [
  'All',
  'Breakdown',
  'Delay',
  'Check-in',
  'Voice Call',
  'Workflow',
  'Approval',
  'Team',
  'System',
];

export default function NotificationsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allItems = useNotificationsStore((s) => s.items);
  const markAsRead = useNotificationsStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationsStore((s) => s.markAllAsRead);

  const items = useMemo(
    () => allItems.filter((item) => item.workspaceId === activeWorkspace.id),
    [allItems, activeWorkspace.id],
  );
  const unreadCount = useMemo(() => items.filter((item) => !item.read).length, [items]);

  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory>('All');

  const filteredItems =
    selectedCategory === 'All' ? items : items.filter((item) => item.category === selectedCategory);

  return (
    <PageContainer>
      <PageHeader
        eyebrow={`Alerts · ${activeWorkspace.workspaceName}`}
        title="Notification Center"
        description="Simulated operational alerts, driver voice call completions, workflow approvals, and workspace notices scoped to this workspace."
        badgeLabel={`${unreadCount} Unread`}
        badgeTone={unreadCount > 0 ? 'coral' : 'powder'}
        actions={
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={() => markAllAsRead(activeWorkspace.id)}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'gap-1.5 disabled:opacity-50',
            )}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all as read
          </button>
        }
      />

      <div
        role="tablist"
        aria-label="Filter notifications by category"
        className="flex flex-wrap gap-2"
      >
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                'min-h-[34px] rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                active
                  ? 'border-navy bg-navy text-frost'
                  : 'border-navy/15 bg-surface text-navy-muted hover:border-navy/30 hover:text-navy',
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      {filteredItems.length > 0 ? (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <NotificationItem key={item.id} item={item} onMarkRead={markAsRead} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No notifications in this category"
          description={`There are currently no simulated ${selectedCategory.toLowerCase()} notifications for ${activeWorkspace.workspaceName}.`}
          action={
            selectedCategory !== 'All' ? (
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
              >
                Show All Categories
              </button>
            ) : undefined
          }
        />
      )}
    </PageContainer>
  );
}
