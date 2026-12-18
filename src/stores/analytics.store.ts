import { create } from 'zustand';
import { ANALYTICS_REFERENCE_DATE_ISO, DEFAULT_COST_ASSUMPTION } from '@/data/predictions.mock';
import type { AnalyticsFilter, CostAssumption } from '@/types/analytics.types';

const STORAGE_KEY = 'fleetvoice_analytics_prefs_v1';

interface PersistedAnalyticsPrefs {
  datePreset: AnalyticsFilter['dateRange']['preset'];
  comparisonPreset: AnalyticsFilter['dateRange']['comparisonPreset'];
  costAssumption: CostAssumption;
}

function defaultFilter(workspaceId = 'ws-primary'): AnalyticsFilter {
  return {
    workspaceId,
    dateRange: {
      preset: 'Last 30 days',
      startDateIso: '2026-11-17',
      endDateIso: ANALYTICS_REFERENCE_DATE_ISO,
      comparisonPreset: 'Previous period',
    },
    region: 'All Regions',
    vehicleCategory: 'All',
    shipmentCategory: 'All',
    customerId: 'All',
    warehouseId: 'All',
    voiceAgentId: 'All',
    incidentCategory: 'All',
  };
}

function readPrefs(): Partial<PersistedAnalyticsPrefs> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedAnalyticsPrefs>;
  } catch {
    return null;
  }
}

function writePrefs(prefs: PersistedAnalyticsPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors cleanly
  }
}

export interface AnalyticsStoreState {
  filter: AnalyticsFilter;
  costAssumption: CostAssumption;
  updateFilter: (patch: Partial<AnalyticsFilter>) => void;
  updateDateRange: (patch: Partial<AnalyticsFilter['dateRange']>) => void;
  setCostAssumption: (next: CostAssumption) => void;
  resetFilter: (workspaceId?: string) => void;
  resetAnalyticsStore: () => void;
}

const seedPrefs = readPrefs();
const initialFilter = defaultFilter('ws-primary');
if (seedPrefs?.datePreset) initialFilter.dateRange.preset = seedPrefs.datePreset;
if (seedPrefs?.comparisonPreset)
  initialFilter.dateRange.comparisonPreset = seedPrefs.comparisonPreset;

const initialCost: CostAssumption = seedPrefs?.costAssumption ?? { ...DEFAULT_COST_ASSUMPTION };

export const useAnalyticsStore = create<AnalyticsStoreState>((set, get) => ({
  filter: initialFilter,
  costAssumption: initialCost,

  updateFilter: (patch) =>
    set((state) => ({
      filter: { ...state.filter, ...patch },
    })),

  updateDateRange: (patch) =>
    set((state) => {
      const nextRange = { ...state.filter.dateRange, ...patch };
      writePrefs({
        datePreset: nextRange.preset,
        comparisonPreset: nextRange.comparisonPreset,
        costAssumption: get().costAssumption,
      });
      return {
        filter: { ...state.filter, dateRange: nextRange },
      };
    }),

  setCostAssumption: (next) => {
    writePrefs({
      datePreset: get().filter.dateRange.preset,
      comparisonPreset: get().filter.dateRange.comparisonPreset,
      costAssumption: next,
    });
    set({ costAssumption: next });
  },

  resetFilter: (workspaceId) =>
    set((state) => ({
      filter: defaultFilter(workspaceId ?? state.filter.workspaceId),
    })),

  resetAnalyticsStore: () =>
    set({
      filter: defaultFilter('ws-primary'),
      costAssumption: { ...DEFAULT_COST_ASSUMPTION },
    }),
}));
