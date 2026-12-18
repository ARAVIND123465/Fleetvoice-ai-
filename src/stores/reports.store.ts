import { create } from 'zustand';
import { INITIAL_SAVED_REPORTS } from '@/data/reports.mock';
import type { ReportConfigurationValues } from '@/schemas/analytics.schema';
import type { AnalyticsReport } from '@/types/report.types';

const STORAGE_KEY = 'fleetvoice_reports_config_v1';

function cloneReports(): AnalyticsReport[] {
  return INITIAL_SAVED_REPORTS.map((r) => ({
    ...r,
    config: {
      ...r.config,
      selectedMetricIds: [...r.config.selectedMetricIds],
      selectedChartIds: [...r.config.selectedChartIds],
    },
  }));
}

function writeNonSensitiveReports(reports: ReadonlyArray<AnalyticsReport>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage error cleanly
  }
}

export interface ReportsStoreState {
  reports: AnalyticsReport[];
  createReport: (
    workspaceId: string,
    config: ReportConfigurationValues,
    actorName: string,
    asDraft?: boolean,
  ) => AnalyticsReport;
  updateReport: (reportId: string, config: ReportConfigurationValues) => void;
  duplicateReport: (reportId: string, actorName: string) => AnalyticsReport | null;
  archiveReport: (reportId: string) => void;
  deleteDraftReport: (reportId: string) => { ok: boolean; error?: string };
  resetReportsStore: () => void;
}

export const useReportsStore = create<ReportsStoreState>((set, get) => ({
  reports: cloneReports(),

  createReport: (workspaceId, config, actorName, asDraft = false) => {
    const id = `RPT-${Math.floor(300 + Math.random() * 680)}`;
    const report: AnalyticsReport = {
      id,
      workspaceId,
      name: config.title.trim(),
      category: config.category,
      dateRangeSummary: `${config.datePreset} vs ${config.comparisonPreset}`,
      createdBy: actorName,
      createdAt: 'Today (Demo)',
      lastModifiedAt: 'Just now',
      status: asDraft ? 'Draft' : 'Saved Preview',
      config: {
        ...config,
        selectedMetricIds: [...config.selectedMetricIds],
        selectedChartIds: [...config.selectedChartIds],
      },
    };
    const next = [report, ...get().reports];
    writeNonSensitiveReports(next);
    set({ reports: next });
    return report;
  },

  updateReport: (reportId, config) => {
    const next = get().reports.map((r) =>
      r.id === reportId
        ? {
            ...r,
            name: config.title.trim(),
            category: config.category,
            dateRangeSummary: `${config.datePreset} vs ${config.comparisonPreset}`,
            lastModifiedAt: 'Just now',
            status: r.status === 'Archived' ? ('Saved Preview' as const) : r.status,
            config: {
              ...config,
              selectedMetricIds: [...config.selectedMetricIds],
              selectedChartIds: [...config.selectedChartIds],
            },
          }
        : r,
    );
    writeNonSensitiveReports(next);
    set({ reports: next });
  },

  duplicateReport: (reportId, actorName) => {
    const found = get().reports.find((r) => r.id === reportId);
    if (!found) return null;
    const copy: AnalyticsReport = {
      ...found,
      id: `RPT-${Math.floor(300 + Math.random() * 680)}`,
      name: `${found.name} (Copy)`,
      createdBy: actorName,
      createdAt: 'Today (Demo)',
      lastModifiedAt: 'Just now',
      status: 'Draft',
      config: {
        ...found.config,
        title: `${found.name} (Copy)`,
        selectedMetricIds: [...found.config.selectedMetricIds],
        selectedChartIds: [...found.config.selectedChartIds],
      },
    };
    const next = [copy, ...get().reports];
    writeNonSensitiveReports(next);
    set({ reports: next });
    return copy;
  },

  archiveReport: (reportId) => {
    const next = get().reports.map((r) =>
      r.id === reportId ? { ...r, status: 'Archived' as const, lastModifiedAt: 'Just now' } : r,
    );
    writeNonSensitiveReports(next);
    set({ reports: next });
  },

  deleteDraftReport: (reportId) => {
    const found = get().reports.find((r) => r.id === reportId);
    if (!found) return { ok: false, error: 'Report not found.' };
    if (found.status !== 'Draft') {
      return {
        ok: false,
        error: 'Only Draft reports can be deleted; archive saved reports instead.',
      };
    }
    const next = get().reports.filter((r) => r.id !== reportId);
    writeNonSensitiveReports(next);
    set({ reports: next });
    return { ok: true };
  },

  resetReportsStore: () => {
    const reset = cloneReports();
    writeNonSensitiveReports(reset);
    set({ reports: reset });
  },
}));
