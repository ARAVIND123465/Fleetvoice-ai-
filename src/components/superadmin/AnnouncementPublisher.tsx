import { useState, type FormEvent } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformAnnouncement } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function AnnouncementPublisher(): JSX.Element {
  const announcements = useSuperAdminStore((s) => s.announcements);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const createAndPublishAnnouncement = useSuperAdminStore((s) => s.createAndPublishAnnouncement);
  const publishExistingAnnouncement = useSuperAdminStore((s) => s.publishExistingAnnouncement);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<PlatformAnnouncement['audience']>('All Workspaces');
  const [severity, setSeverity] = useState<PlatformAnnouncement['severity']>('Info');

  const canManage = hasPlatformPermission(role, 'platform.announcements.manage');

  const handleSubmit = (e: FormEvent, publishNow: boolean) => {
    e.preventDefault();
    if (!canManage || title.trim().length < 4 || body.trim().length < 8) return;
    createAndPublishAnnouncement({
      title: title.trim(),
      body: body.trim(),
      audience,
      severity,
      publishNow,
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Workspace Notification Integration:</strong> Publishing a platform announcement
        immediately dispatches a simulated System notification into matching tenant workspaces (
        <code>useNotificationsStore</code>) alongside a platform audit log entry.
      </div>

      {canManage ? (
        <form onSubmit={(e) => handleSubmit(e, true)} className="fv-card space-y-3 p-5">
          <strong className="flex items-center gap-1.5 font-display text-base font-semibold text-navy">
            <Megaphone className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Compose Platform Announcement
          </strong>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 font-semibold text-navy sm:col-span-1">
              <span>Target Audience</span>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as PlatformAnnouncement['audience'])}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
              >
                <option value="All Workspaces">All Workspaces</option>
                <option value="Professional & Enterprise">Professional &amp; Enterprise</option>
                <option value="Trial Workspaces">Trial Workspaces</option>
              </select>
            </label>
            <label className="space-y-1 font-semibold text-navy sm:col-span-1">
              <span>Severity</span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as PlatformAnnouncement['severity'])}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
              >
                <option value="Info">Info</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Important">Important</option>
              </select>
            </label>
            <label className="space-y-1 font-semibold text-navy sm:col-span-1">
              <span>Headline *</span>
              <input
                type="text"
                aria-label="Announcement headline"
                placeholder="Scheduled Tamil TTS tuning release..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
              />
            </label>
          </div>

          <label className="block space-y-1 font-semibold text-navy">
            <span>Announcement Message *</span>
            <textarea
              rows={2}
              aria-label="Announcement body"
              placeholder="Write clear tenant communication..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 p-2.5"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Publish to Tenant Notifications
            </button>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, false)}
              className="rounded-xl border border-navy/15 bg-surface px-3.5 py-2 font-semibold text-navy hover:bg-powder-soft"
            >
              Save Draft
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-2.5">
        {announcements.map((ann) => (
          <article
            key={ann.id}
            className="fv-card flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold text-coral-deep">{ann.id}</span>
                <StatusBadge tone={ann.status === 'Published' ? 'success' : 'powder'}>
                  {ann.status}
                </StatusBadge>
                <span className="text-[11px] text-navy-muted">{ann.audience}</span>
              </div>
              <strong className="mt-1 block text-sm text-navy">{ann.title}</strong>
              <p className="mt-0.5 text-navy-muted">{ann.body}</p>
            </div>
            {canManage && ann.status !== 'Published' ? (
              <button
                type="button"
                onClick={() => publishExistingAnnouncement(ann.id)}
                className="btn-primary text-xs"
              >
                Publish Now
              </button>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
