import { ArrowLeft, Eye, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWebhookSimulation } from '@/hooks/useWebhookSimulation';
import { useWebhooksStore } from '@/stores/webhooks.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { WebhookConfigurationForm } from '@/components/integrations/webhooks/WebhookConfigurationForm';
import { WebhookEventInspector } from '@/components/integrations/webhooks/WebhookEventInspector';

export default function WebhooksPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const createWebhook = useWebhooksStore((s) => s.createWebhook);
  const {
    workspaceWebhooks,
    workspaceEvents,
    toggleWebhookStatus,
    ingestSimulatedEvent,
    replayFailedEvent,
  } = useWebhookSimulation();

  return (
    <PageContainer className="max-w-[1400px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Event Subscriptions`}
        title="Webhooks & Event Inspector"
        description="Configure incoming and outgoing logistics webhook previews, verify mock HMAC signatures, replay failed deliveries, and prevent duplicate event processing."
        badgeLabel="Simulation Only"
        badgeTone="powder"
        actions={
          <Link
            to="/app/integrations"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Integrations Hub
          </Link>
        }
      />

      <WebhookConfigurationForm
        onCreateWebhook={(vals) => createWebhook(activeWorkspace.id, vals)}
      />

      <section className="fv-card space-y-3 p-5 text-xs">
        <strong className="font-display text-base font-semibold text-navy">
          Configured Workspace Webhooks ({workspaceWebhooks.length})
        </strong>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {workspaceWebhooks.map((wh) => (
            <article
              key={wh.id}
              className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3.5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/app/integrations/webhooks/${wh.id}`}
                    className="font-semibold text-navy hover:text-coral-deep"
                  >
                    {wh.name}
                  </Link>
                  <StatusBadge tone={wh.status === 'Active (Simulated)' ? 'success' : 'coral'}>
                    {wh.status}
                  </StatusBadge>
                </div>
                <p className="text-[11px] text-navy-muted">
                  {wh.direction} · {wh.eventType} · Last: {wh.lastSimulatedDelivery}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/app/integrations/webhooks/${wh.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  Inspect
                </Link>
                <button
                  type="button"
                  onClick={() => toggleWebhookStatus(wh.id)}
                  aria-label={`Toggle status for ${wh.name}`}
                  className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 font-semibold text-navy"
                >
                  {wh.status === 'Active (Simulated)' ? (
                    <Pause className="inline h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Play className="inline h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <WebhookEventInspector
        events={workspaceEvents}
        onReplayEvent={(evId) => replayFailedEvent(evId)}
        onSimulateEventWithId={(eventId) =>
          ingestSimulatedEvent({
            workspaceId: activeWorkspace.id,
            webhookId: workspaceWebhooks[0]?.id ?? 'WHK-101',
            eventId,
            payloadJson: `{"eventId":"${eventId}","shipmentId":"SHP-4812","simulated":true}`,
          })
        }
      />
    </PageContainer>
  );
}
