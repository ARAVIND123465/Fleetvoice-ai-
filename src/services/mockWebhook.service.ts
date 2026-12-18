import type { WebhookConfiguration, WebhookEvent } from '@/types/webhook.types';

export function simulateWebhookDelivery(params: {
  sourceEvent: WebhookEvent;
  webhook?: WebhookConfiguration;
  processedEventIds: ReadonlySet<string>;
  forceDuplicateCheck?: boolean;
}): {
  event: WebhookEvent;
  duplicateBlocked: boolean;
} {
  const { sourceEvent, webhook, processedEventIds, forceDuplicateCheck = false } = params;

  if (forceDuplicateCheck && processedEventIds.has(sourceEvent.id)) {
    return {
      duplicateBlocked: true,
      event: {
        ...sourceEvent,
        processingStatus: 'Duplicate Ignored',
        errorDetail: `Duplicate delivery for ${sourceEvent.id} ignored safely via idempotency guard.`,
      },
    };
  }

  const maxRetry = webhook?.retryMaxAttempts ?? 2;
  return {
    duplicateBlocked: false,
    event: {
      ...sourceEvent,
      processingStatus: 'Processed (Sim)',
      deliveryAttempts: Math.min(maxRetry + 1, sourceEvent.deliveryAttempts + 1),
      simulatedResponseCode: 200,
      signatureVerified: webhook?.signatureVerificationMode !== 'None',
      errorDetail: undefined,
      timestamp: 'Just now (Simulated Replay)',
    },
  };
}
