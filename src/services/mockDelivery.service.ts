import type { DeliveryConfirmationFormValues } from '@/schemas/delivery.schema';

export interface DeliveryValidationResult {
  canMarkFullyDelivered: boolean;
  hasDiscrepancy: boolean;
  warningMessage: string | null;
}

export function validateDeliveryConfirmation(
  expectedPackageCount: number,
  values: Pick<
    DeliveryConfirmationFormValues,
    | 'deliveredPackageCount'
    | 'missingPackageCount'
    | 'damagedPackageCount'
    | 'condition'
    | 'discrepancyReviewedByOperator'
  >,
): DeliveryValidationResult {
  const totalAccounted = values.deliveredPackageCount;
  const hasCountMismatch =
    values.missingPackageCount > 0 ||
    values.damagedPackageCount > 0 ||
    totalAccounted < expectedPackageCount ||
    values.condition !== 'Intact';

  if (hasCountMismatch && !values.discrepancyReviewedByOperator) {
    return {
      canMarkFullyDelivered: false,
      hasDiscrepancy: true,
      warningMessage:
        'Unresolved package discrepancy or condition variance detected. Confirm operator discrepancy review before completing delivery.',
    };
  }

  return {
    canMarkFullyDelivered: values.condition !== 'Rejected',
    hasDiscrepancy: hasCountMismatch,
    warningMessage: null,
  };
}
