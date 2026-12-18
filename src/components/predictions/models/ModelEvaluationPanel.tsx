import type { ModelRegistryEntry } from '@/types/model.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ModelEvaluationPanel({ model }: { model: ModelRegistryEntry }): JSX.Element {
  const ev = model.evaluation;

  return (
    <section className="dark-surface rounded-card border border-navy bg-navy p-5 text-xs text-frost">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-frost/15 pb-3">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase text-coral">
            {model.id} · {model.category} · {model.version}
          </span>
          <h3 className="mt-0.5 font-display text-lg font-semibold text-frost">
            Model Evaluation Preview — {model.name}
          </h3>
          <p className="mt-0.5 text-powder">{ev.note}</p>
        </div>
        <StatusBadge tone="coral">{ev.statusLabel}</StatusBadge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-2 rounded-xl border border-frost/15 bg-navy-mid/70 p-4">
          <strong className="block text-powder">Classification Metrics</strong>
          <ul className="space-y-1 font-mono text-[11px]">
            <li>Precision: {ev.classificationMetrics.precision}</li>
            <li>Recall: {ev.classificationMetrics.recall}</li>
            <li>F1-score: {ev.classificationMetrics.f1Score}</li>
            <li>ROC-AUC: {ev.classificationMetrics.rocAuc}</li>
          </ul>
          <p className="text-[11px] text-frost/80">
            Confusion Matrix: {ev.classificationMetrics.confusionMatrixNote}
          </p>
          <p className="text-[11px] text-frost/80">
            Calibration: {ev.classificationMetrics.calibrationNote}
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-frost/15 bg-navy-mid/70 p-4">
          <strong className="block text-powder">Regression Metrics</strong>
          <ul className="space-y-1 font-mono text-[11px]">
            <li>MAE: {ev.regressionMetrics.mae}</li>
            <li>RMSE: {ev.regressionMetrics.rmse}</li>
          </ul>
          <p className="text-[11px] text-frost/80">
            Error Distribution: {ev.regressionMetrics.errorDistributionNote}
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-frost/15 bg-navy-mid/70 p-4">
          <strong className="block text-powder">Forecasting Metrics</strong>
          <ul className="space-y-1 font-mono text-[11px]">
            <li>MAE: {ev.forecastingMetrics.mae}</li>
            <li>WAPE: {ev.forecastingMetrics.wape}</li>
          </ul>
          <p className="text-[11px] text-frost/80">
            Horizon Error: {ev.forecastingMetrics.horizonErrorNote}
          </p>
        </div>
      </div>
    </section>
  );
}
