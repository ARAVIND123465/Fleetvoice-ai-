import { Link } from 'react-router-dom';
import { useNotificationsStore } from '@/stores/notifications.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function BillingNotificationPanel({ workspaceId }: { workspaceId: string }): JSX.Element {
  const items = useNotificationsStore((s) => s.items);
  const markAsRead = useNotificationsStore((s) => s.markAsRead);

  const billingAlerts = items.filter(
    (i) => i.workspaceId === workspaceId && i.targetRoute.startsWith('/app/billing'),
  );

  return (
    <section className="fv-card space-y-3 p-5 text-xs">
      <div className="flex items-center justify-between border-b border-navy/10 pb-2.5">
        <strong className="font-display text-base font-semibold text-navy">
          In-App Billing Notifications ({billingAlerts.filter((b) => !b.read).length} Unread)
        </strong>
        <Link to="/app/billing/alerts" className="font-semibold text-coral-deep hover:underline">
          Configure Alert Rules
        </Link>
      </div>

      {billingAlerts.length === 0 ? (
        <p className="text-navy-muted">No unread billing notifications in this workspace.</p>
      ) : (
        <ul className="space-y-2">
          {billingAlerts.slice(0, 5).map((item) => (
            <li
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                item.read ? 'border-navy/10 bg-frost/50' : 'border-coral-deep/30 bg-coral-soft/20'
              }`}
            >
              <div>
                <strong className="text-navy">{item.title}</strong>
                <p className="text-[11px] text-navy-muted">{item.message}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone={item.read ? 'powder' : 'coral'}>
                  {item.read ? 'Read' : 'Unread'}
                </StatusBadge>
                {!item.read ? (
                  <button
                    type="button"
                    onClick={() => markAsRead(item.id)}
                    className="font-semibold text-navy hover:text-coral-deep"
                  >
                    Mark Read
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
