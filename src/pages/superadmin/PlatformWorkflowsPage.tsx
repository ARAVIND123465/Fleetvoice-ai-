import { Workflow } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformWorkflowsPage(): JSX.Element {
  const queues = [
    {
      name: 'Breakdown Recovery Trigger Queue',
      workers: 8,
      avgRunMs: 320,
      state: 'Simulated Nominal',
    },
    {
      name: 'Approval Notification Dispatcher',
      workers: 4,
      avgRunMs: 145,
      state: 'Simulated Nominal',
    },
    {
      name: 'Scheduled Driver Check-In Cron',
      workers: 6,
      avgRunMs: 280,
      state: 'Simulated Nominal',
    },
  ];

  return (
    <PlatformGuard permission="platform.workflows.view" areaName="Workflow Runtime Ops">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Automation Worker Pool"
          title="Platform Workflow Engine Monitoring"
          description="Observe simulated execution queue throughput and retry backoff policies without reading private customer workflow payloads."
          badgeLabel="Simulated Queue Monitor"
          badgeTone="powder"
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {queues.map((q) => (
            <article key={q.name} className="fv-card space-y-2 p-5">
              <div className="flex items-center gap-2">
                <Workflow className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                <strong className="font-display text-sm text-navy">{q.name}</strong>
              </div>
              <p className="text-navy-muted">
                Active workers: <strong className="text-navy">{q.workers}</strong> · Avg step
                duration: <strong className="text-navy">{q.avgRunMs}ms</strong>
              </p>
              <span className="inline-block rounded-lg bg-powder-soft px-2 py-0.5 text-[10px] font-semibold text-navy">
                {q.state}
              </span>
            </article>
          ))}
        </div>
      </div>
    </PlatformGuard>
  );
}
