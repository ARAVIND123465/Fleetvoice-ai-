export type ConfirmationMethod =
  | 'Manual operator confirmation'
  | 'Simulated driver voice confirmation'
  | 'Demonstration document reference';

export type DeliveryCondition = 'Intact' | 'Partial shortage' | 'Minor damage' | 'Rejected';

export interface ProofOfDelivery {
  referenceId: string;
  documentLabel: string;
  capturedAt: string;
  simulatedOnly: true;
}

export interface DeliveryConfirmation {
  id: string;
  workspaceId: string;
  shipmentId: string;
  deliveredAt: string;
  recipientNamePlaceholder: string;
  deliveredPackageCount: number;
  missingPackageCount: number;
  damagedPackageCount: number;
  condition: DeliveryCondition;
  notes: string;
  confirmationMethod: ConfirmationMethod;
  relatedConversationId?: string;
  discrepancyReviewedByOperator: boolean;
  exceptionReported: boolean;
  proofOfDelivery: ProofOfDelivery;
}
