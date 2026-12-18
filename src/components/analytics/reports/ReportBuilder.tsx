import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, FilePlus2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import {
  COMPARISON_PRESETS,
  DATE_RANGE_PRESETS,
  REPORT_CATEGORIES,
  reportConfigurationSchema,
  type ReportConfigurationValues,
} from '@/schemas/analytics.schema';
import type { AnalyticsMetric } from '@/types/analytics.types';

const AVAILABLE_METRICS = [
  { id: 'totalShipments', label: 'Total Shipments' },
  { id: 'completedDeliveries', label: 'Completed Deliveries' },
  { id: 'onTimeDeliveryRate', label: 'On-Time Delivery Rate' },
  { id: 'shipmentDelayRate', label: 'Shipment Delay Rate' },
  { id: 'fleetUtilization', label: 'Fleet Utilization' },
  { id: 'aiResolutionRate', label: 'AI Resolution Rate' },
  { id: 'avgIncidentResolutionTime', label: 'Avg Incident Resolution Time' },
  { id: 'workflowSuccessRate', label: 'Workflow Success Rate' },
  { id: 'estimatedOperationalTimeSavings', label: 'Est. Time Savings' },
] as const;

const AVAILABLE_CHARTS = [
  { id: 'shipment-volume', label: 'Shipment Volume Trend' },
  { id: 'voice-outcomes', label: 'Voice Conversation Outcomes' },
  { id: 'incident-severity', label: 'Incident Severity Mix' },
  { id: 'warehouse-wait', label: 'Warehouse Wait Comparison' },
  { id: 'risk-distribution', label: 'Predictive Risk Distribution' },
] as const;

export function ReportBuilder({
  initialConfig,
  onSaveReport,
  metricsSnapshot,
}: {
  initialConfig?: ReportConfigurationValues;
  metricsSnapshot: ReadonlyArray<AnalyticsMetric>;
  onSaveReport: (values: ReportConfigurationValues, asDraft: boolean) => void;
}): JSX.Element {
  const [previewMode, setPreviewMode] = useState(false);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ReportConfigurationValues>({
    resolver: zodResolver(reportConfigurationSchema),
    defaultValues: initialConfig ?? {
      title: '',
      category: 'Executive Operations Report',
      datePreset: 'Last 30 days',
      comparisonPreset: 'Previous period',
      regionFilter: 'All Regions',
      selectedMetricIds: ['totalShipments', 'onTimeDeliveryRate', 'aiResolutionRate'],
      selectedChartIds: ['shipment-volume', 'voice-outcomes'],
      demonstrationNotes: 'Generated from non-sensitive workspace simulation metrics.',
    },
  });

  const watched = watch();

  const toggleId = (field: 'selectedMetricIds' | 'selectedChartIds', id: string) => {
    const cur = watched[field];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setValue(field, next, { shouldValidate: true });
  };

  return (
    <form
      onSubmit={handleSubmit((vals) => onSaveReport(vals, false))}
      className="fv-card space-y-5 p-6 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <strong className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-navy">
          <FilePlus2 className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          Configure Custom Operational Report (Simulation)
        </strong>
        <button
          type="button"
          onClick={() => setPreviewMode((p) => !p)}
          className="rounded-xl border border-navy/15 bg-frost px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          {previewMode ? 'Hide Inline Preview' : 'Preview Selected Metrics'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Report Title</span>
          <input
            type="text"
            placeholder="e.g., Q4 Tamil Nadu SLA Review"
            {...register('title')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.title ? (
            <span className="block text-[11px] text-coral-deep">{errors.title.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Report Category</span>
          <select
            {...register('category')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {REPORT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Date Window</span>
          <select
            {...register('datePreset')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {DATE_RANGE_PRESETS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Comparison Baseline</span>
          <select
            {...register('comparisonPreset')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {COMPARISON_PRESETS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy md:col-span-2">
          <span>Operational Region Scope</span>
          <select
            {...register('regionFilter')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {OPERATIONAL_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <strong className="text-navy">Included Metrics</strong>
        {errors.selectedMetricIds ? (
          <span className="block text-[11px] text-coral-deep">
            {errors.selectedMetricIds.message}
          </span>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_METRICS.map((m) => (
            <label
              key={m.id}
              className="flex items-center gap-1.5 rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 font-semibold text-navy"
            >
              <input
                type="checkbox"
                checked={watched.selectedMetricIds.includes(m.id)}
                onChange={() => toggleId('selectedMetricIds', m.id)}
                className="accent-coral"
              />
              {m.label}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <strong className="text-navy">Included Charts</strong>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_CHARTS.map((c) => (
            <label
              key={c.id}
              className="flex items-center gap-1.5 rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 font-semibold text-navy"
            >
              <input
                type="checkbox"
                checked={watched.selectedChartIds.includes(c.id)}
                onChange={() => toggleId('selectedChartIds', c.id)}
                className="accent-coral"
              />
              {c.label}
            </label>
          ))}
        </div>
      </div>

      <label className="block space-y-1 font-semibold text-navy">
        <span>Demonstration Notes (Non-Sensitive Only)</span>
        <textarea
          rows={2}
          {...register('demonstrationNotes')}
          className="w-full rounded-xl border border-navy/15 bg-frost/70 p-3 text-navy"
        />
      </label>

      {previewMode ? (
        <div className="space-y-2 rounded-xl border border-powder-deep/30 bg-powder-soft/25 p-4">
          <strong className="text-navy">
            Live Metric Preview ({watched.selectedMetricIds.length} selected)
          </strong>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {metricsSnapshot
              .filter((m) => watched.selectedMetricIds.includes(m.id))
              .map((m) => (
                <div key={m.id} className="rounded-lg border border-navy/10 bg-surface p-2">
                  <span className="text-[10px] text-navy-muted">{m.label}</span>
                  <strong className="block font-display text-sm text-navy">{m.displayValue}</strong>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={handleSubmit((vals) => onSaveReport(vals, true))}
          className="rounded-xl border border-navy/15 bg-surface px-4 py-2 font-semibold text-navy hover:bg-powder-soft"
        >
          Save as Draft
        </button>
        <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Save Report Configuration
        </button>
      </div>
    </form>
  );
}
