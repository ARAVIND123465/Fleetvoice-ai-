import { Link } from 'react-router-dom';
import type { AppNotificationItem } from '@/types/notification.types';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface NotificationItemProps {
  item: AppNotificationItem;
  onMarkRead: (id: string) => void;
  onNavigate?: () => void;
}

export function NotificationItem({
  item,
  onMarkRead,
  onNavigate,
}: NotificationItemProps): JSX.Element {
  return (
    <div
      className={cn(
        'rounded-xl border p-3 transition-colors',
        item.read ? 'border-navy/10 bg-surface' : 'border-navy/20 bg-powder-soft/40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {!item.read ? (
            <span aria-label="Unread notification" className="h-2 w-2 rounded-full bg-coral" />
          ) : null}
          <StatusBadge tone={item.severity}>{item.category}</StatusBadge>
          <span className="text-[11px] text-navy-muted">{item.timestampLabel}</span>
        </div>

        {!item.read ? (
          <button
            type="button"
            onClick={() => onMarkRead(item.id)}
            className="text-[11px] font-semibold text-navy underline underline-offset-2 hover:text-coral-deep"
          >
            Mark as read
          </button>
        ) : null}
      </div>

      <Link
        to={item.targetRoute}
        onClick={() => {
          onMarkRead(item.id);
          onNavigate?.();
        }}
        className="mt-1.5 block text-left"
      >
        <strong className="block text-xs font-bold text-navy hover:underline">{item.title}</strong>
        <p className="mt-0.5 text-xs text-navy-muted">{item.message}</p>
      </Link>
    </div>
  );
}
