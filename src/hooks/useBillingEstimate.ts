import { useMemo } from 'react';
import { calculateDetailedBillingEstimate } from '@/services/billingCalculation.service';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useBillingEstimate() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const costConfig = useBillingStore((s) => s.costConfig);
  const updateCostConfig = useBillingStore((s) => s.updateCostConfig);

  const estimate = useMemo(() => calculateDetailedBillingEstimate(costConfig), [costConfig]);

  return {
    activeWorkspace,
    costConfig,
    updateCostConfig,
    estimate,
  };
}
