import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useWebhookSimulation } from '@/hooks/useWebhookSimulation';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { WebhookEventInspector } from '@/components/integrations/webhooks/WebhookEventInspector';

export default function WebhookDetailPage(): JSX.Element {
  const { webhookId } = useParams<{ webhookId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { webhook, workspaceEvents, toggleWebhookStatus, ingestSimulatedEvent, replayFailedEvent } =
    useWebhookSimulation(webhookId);

  if (!webhook) {
    return (
      <PageContainer>
        <EmptyState
          title="Webhook configuration not found"
          description="Select an existing webhook from the Webhooks dashboard."
          action={
            <Link to="/app/integrations/webhooks" className="btn-primary text-xs">
              Back to Webhooks
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1320px] space-y-6">
      <PageHeader
        eyebrow={`${webhook.id} · ${webhook.direction} · ${webhook.eventType}`}
        title={webhook.name}
        description={`${webhook.destinationPlaceholder} · Signature: ${webhook.signatureVerificationMode}`}
        badgeLabel={webhook.status}
        badgeTone={webhook.status === 'Active (Simulated)' ? 'success' : 'coral'}
        actions={
          <>
            <Link
              to="/app/integrations/webhooks"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Webhooks
            </Link>
            <button
              type="button"
              onClick={() => toggleWebhookStatus(webhook.id)}
              className="btn-primary text-xs"
            >
              {webhook.status === 'Active (Simulated)' ? 'Pause Webhook' : 'Activate Webhook'}
            </button>
          </>
        }
      />

      <WebhookEventInspector
        events={workspaceEvents}
        onReplayEvent={(evId) => replayFailedEvent(evId)}
        onSimulateEventWithId={(eventId) =>
          ingestSimulatedEvent({
            workspaceId: activeWorkspace.id,
            webhookId: webhook.id,
            eventId,
            payloadJson: `{"eventId":"${eventId}","webhookId":"${webhook.id}","simulated":true}`,
          })
        }
      />
    </PageContainer>
  );
}
