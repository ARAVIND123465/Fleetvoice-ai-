import { create } from 'zustand';
import { INITIAL_WEBHOOK_CONFIGS, INITIAL_WEBHOOK_EVENTS } from '@/data/webhookEvents.mock';
import type { WebhookConfigValues } from '@/schemas/webhook.schema';
import { simulateWebhookDelivery } from '@/services/mockWebhook.service';
import type { WebhookConfiguration, WebhookEvent } from '@/types/webhook.types';

export interface WebhooksStoreState {
  webhooks: WebhookConfiguration[];
  events: WebhookEvent[];
  processedEventIds: string[];

  createWebhook: (workspaceId: string, values: WebhookConfigValues) => WebhookConfiguration;
  toggleWebhookStatus: (webhookId: string) => void;

  ingestSimulatedEvent: (params: {
    workspaceId: string;
    webhookId: string;
    eventId: string;
    payloadJson: string;
  }) => { event: WebhookEvent; duplicateBlocked: boolean };

  replayFailedEvent: (eventId: string) => WebhookEvent | null;
  resetWebhooksStore: () => void;
}

export const useWebhooksStore = create<WebhooksStoreState>((set, get) => ({
  webhooks: INITIAL_WEBHOOK_CONFIGS.map((w) => ({ ...w })),
  events: INITIAL_WEBHOOK_EVENTS.map((e) => ({ ...e })),
  processedEventIds: INITIAL_WEBHOOK_EVENTS.filter(
    (e) => e.processingStatus === 'Processed (Sim)',
  ).map((e) => e.id),

  createWebhook: (workspaceId, values) => {
    const created: WebhookConfiguration = {
      id: `WHK-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId,
      name: values.name.trim(),
      direction: values.direction,
      eventType: values.eventType,
      destinationPlaceholder: values.destinationPlaceholder.trim(),
      authPreference: values.authPreference,
      signatureVerificationMode: values.signatureVerificationMode,
      retryMaxAttempts: values.retryMaxAttempts,
      status: 'Active (Simulated)',
      lastSimulatedDelivery: 'Configured (Not fired yet)',
    };
    set((state) => ({ webhooks: [created, ...state.webhooks] }));
    return created;
  },

  toggleWebhookStatus: (webhookId) => {
    set((state) => ({
      webhooks: state.webhooks.map((w) =>
        w.id === webhookId
          ? { ...w, status: w.status === 'Active (Simulated)' ? 'Paused' : 'Active (Simulated)' }
          : w,
      ),
    }));
  },

  ingestSimulatedEvent: ({ workspaceId, webhookId, eventId, payloadJson }) => {
    const wh = get().webhooks.find((w) => w.id === webhookId);
    const processedSet = new Set(get().processedEventIds);

    const baseEvent: WebhookEvent = {
      id: eventId,
      workspaceId,
      webhookId,
      sourceIntegrationName: wh?.name ?? 'Custom Webhook Simulator',
      eventType: wh?.eventType ?? 'Shipment status changed',
      timestamp: 'Just now (Simulated)',
      headersJson: `{"X-Event-Id":"${eventId}","X-Signature":"[BACKEND_MANAGED]"}`,
      payloadJson,
      signatureVerified: wh?.signatureVerificationMode !== 'None',
      processingStatus: 'Processed (Sim)',
      deliveryAttempts: 1,
      simulatedResponseCode: 200,
    };

    const { event, duplicateBlocked } = simulateWebhookDelivery({
      sourceEvent: baseEvent,
      webhook: wh,
      processedEventIds: processedSet,
      forceDuplicateCheck: true,
    });

    set((state) => ({
      events: [event, ...state.events],
      processedEventIds: duplicateBlocked
        ? state.processedEventIds
        : [...state.processedEventIds, event.id],
    }));

    return { event, duplicateBlocked };
  },

  replayFailedEvent: (eventId) => {
    const target = get().events.find((e) => e.id === eventId);
    if (!target) return null;
    const wh = get().webhooks.find((w) => w.id === target.webhookId);
    const processedSet = new Set(get().processedEventIds);

    const { event } = simulateWebhookDelivery({
      sourceEvent: target,
      webhook: wh,
      processedEventIds: processedSet,
      forceDuplicateCheck: target.processingStatus === 'Processed (Sim)',
    });

    set((state) => ({
      events: state.events.map((e) => (e.id === eventId ? event : e)),
      processedEventIds:
        event.processingStatus === 'Processed (Sim)' && !state.processedEventIds.includes(event.id)
          ? [...state.processedEventIds, event.id]
          : state.processedEventIds,
    }));

    return event;
  },

  resetWebhooksStore: () =>
    set({
      webhooks: INITIAL_WEBHOOK_CONFIGS.map((w) => ({ ...w })),
      events: INITIAL_WEBHOOK_EVENTS.map((e) => ({ ...e })),
      processedEventIds: INITIAL_WEBHOOK_EVENTS.filter(
        (e) => e.processingStatus === 'Processed (Sim)',
      ).map((e) => e.id),
    }),
}));
