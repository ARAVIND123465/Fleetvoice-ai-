import { useMemo } from 'react';
import { useWebhooksStore } from '@/stores/webhooks.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useWebhookSimulation(webhookId?: string) {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const webhooks = useWebhooksStore((s) => s.webhooks);
  const events = useWebhooksStore((s) => s.events);
  const toggleWebhookStatus = useWebhooksStore((s) => s.toggleWebhookStatus);
  const ingestSimulatedEvent = useWebhooksStore((s) => s.ingestSimulatedEvent);
  const replayFailedEvent = useWebhooksStore((s) => s.replayFailedEvent);

  const workspaceWebhooks = useMemo(
    () => webhooks.filter((w) => w.workspaceId === workspaceId),
    [webhooks, workspaceId],
  );

  const webhook = useMemo(
    () => (webhookId ? (workspaceWebhooks.find((w) => w.id === webhookId) ?? null) : null),
    [workspaceWebhooks, webhookId],
  );

  const workspaceEvents = useMemo(
    () =>
      events.filter(
        (e) => e.workspaceId === workspaceId && (!webhookId || e.webhookId === webhookId),
      ),
    [events, workspaceId, webhookId],
  );

  return {
    workspaceId,
    workspaceWebhooks,
    webhook,
    workspaceEvents,
    toggleWebhookStatus,
    ingestSimulatedEvent,
    replayFailedEvent,
  };
}
