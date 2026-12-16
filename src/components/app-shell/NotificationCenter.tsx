import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNotificationsStore } from '@/stores/notifications.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { NotificationItem } from './NotificationItem';

export function NotificationCenter(): JSX.Element {
  const [open, setOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const items = useNotificationsStore((s) => s.items);
  const markAsRead = useNotificationsStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationsStore((s) => s.markAllAsRead);

  const workspaceItems = items.filter((item) => item.workspaceId === activeWorkspaceId);
  const unreadCount = workspaceItems.filter((item) => !item.read).length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Notifications (${unreadCount} unread)`}
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy/15 bg-surface text-navy transition-colors hover:bg-frost"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-coral px-1 text-[10px] font-extrabold text-navy">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Simulated notifications"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(360px,calc(100vw-24px))] rounded-2xl border border-navy/15 bg-surface p-3 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
            <div>
              <strong className="text-sm font-bold text-navy">Notifications</strong>
              <span className="ml-2 text-[11px] font-semibold text-navy-muted">Simulated</span>
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => markAllAsRead(activeWorkspaceId)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-coral-deep"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all as read
              </button>
            ) : null}
          </div>

          <div className="mt-2.5 max-h-[320px] space-y-2 overflow-y-auto pr-0.5">
            {workspaceItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-navy-muted">
                No simulated notifications for this workspace.
              </p>
            ) : (
              workspaceItems
                .slice(0, 5)
                .map((item) => (
                  <NotificationItem
                    key={item.id}
                    item={item}
                    onMarkRead={markAsRead}
                    onNavigate={() => setOpen(false)}
                  />
                ))
            )}
          </div>

          <div className="mt-3 border-t border-navy/10 pt-2.5 text-center">
            <Link
              to="/app/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-bold text-navy underline underline-offset-4 hover:text-coral-deep"
            >
              View all notifications
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
