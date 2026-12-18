import { create } from 'zustand';
import { INITIAL_USAGE_EVENTS } from '@/data/usageEvents.mock';
import type { UsageEvent } from '@/types/usage.types';

function cloneEvents(): UsageEvent[] {
  return INITIAL_USAGE_EVENTS.map((e) => ({ ...e }));
}

export interface UsageStoreState {
  events: UsageEvent[];
  selectedBillingPeriodId: string;

  setBillingPeriodId: (periodId: string) => void;
  recordSimulatedUsageEvent: (event: UsageEvent) => {
    accepted: boolean;
    duplicateBlocked: boolean;
  };
  resetUsageStore: () => void;
}

export const useUsageStore = create<UsageStoreState>((set, get) => ({
  events: cloneEvents(),
  selectedBillingPeriodId: 'BP-2026-12',

  setBillingPeriodId: (selectedBillingPeriodId) => set({ selectedBillingPeriodId }),

  recordSimulatedUsageEvent: (event) => {
    if (!Number.isFinite(event.quantity) || event.quantity < 0 || !event.idempotencyKey) {
      return { accepted: false, duplicateBlocked: false };
    }
    const exists = get().events.some(
      (e) => e.workspaceId === event.workspaceId && e.idempotencyKey === event.idempotencyKey,
    );
    if (exists) {
      return { accepted: false, duplicateBlocked: true };
    }

    set((state) => ({ events: [event, ...state.events] }));
    return { accepted: true, duplicateBlocked: false };
  },

  resetUsageStore: () =>
    set({
      events: cloneEvents(),
      selectedBillingPeriodId: 'BP-2026-12',
    }),
}));
