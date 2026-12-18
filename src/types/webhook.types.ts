import type { AuthenticationMethod } from './integration.types';

export type WebhookEventCategory =
  | 'Shipment created'
  | 'Shipment status changed'
  | 'Shipment delayed'
  | 'Vehicle location updated'
  | 'Vehicle breakdown reported'
  | 'Driver check-in completed'
  | 'Incident created'
  | 'Incident resolved'
  | 'Approval completed'
  | 'Workflow completed'
  | 'Delivery confirmed'
  | 'Geofence entered'
  | 'Geofence exited';

export interface WebhookConfiguration {
  id: string;
  workspaceId: string;
  name: string;
  direction: 'Incoming Preview' | 'Outgoing Preview';
  eventType: WebhookEventCategory;
  destinationPlaceholder: string;
  authPreference: AuthenticationMethod;
  signatureVerificationMode: 'HMAC-SHA256 Preview (Backend Managed)' | 'None';
  retryMaxAttempts: number;
  status: 'Active (Simulated)' | 'Paused';
  lastSimulatedDelivery: string;
}

export interface WebhookEvent {
  id: string;
  workspaceId: string;
  webhookId: string;
  sourceIntegrationName: string;
  eventType: WebhookEventCategory;
  timestamp: string;
  headersJson: string;
  payloadJson: string;
  signatureVerified: boolean;
  processingStatus: 'Processed (Sim)' | 'Failed' | 'Duplicate Ignored';
  deliveryAttempts: number;
  simulatedResponseCode: number;
  relatedWorkflowExecutionId?: string;
  errorDetail?: string;
}
