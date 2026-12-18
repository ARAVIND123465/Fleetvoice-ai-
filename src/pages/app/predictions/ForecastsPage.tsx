import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FORECAST_CATEGORIES } from '@/data/forecasts.mock';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import type { ForecastCategory, ForecastHorizonDays } from '@/types/prediction.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ForecastChart } from '@/components/predictions/forecasts/ForecastChart';
import { WhatIfSimulator } from '@/components/predictions/simulator/WhatIfSimulator';

const HORIZONS: ReadonlyArray<ForecastHorizonDays> = [7, 14, 30];

export default function ForecastsPage(): JSX.Element {
  const {
    activeWorkspace,
    forecastCategory,
    forecastHorizonDays,
    forecastSeries,
    setForecastCategory,
    setForecastHorizon,
  } = usePredictionAssessment();

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Horizon Projections`}
        title="Operational Forecasting & What-If Simulator"
        description="Deterministic future trend projections separating historical observations from simulated horizons, paired with an isolated operational what-if simulator."
        badgeLabel="Simulation Mode · No Trained Time-Series Models"
        badgeTone="coral"
        actions={
          <Link
            to="/app/predictions"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Predictive Hub
          </Link>
        }
      />

      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <label className="flex flex-wrap items-center gap-2 font-semibold text-navy">
          <span>Forecast Category:</span>
          <select
            aria-label="Select forecast category"
            value={forecastCategory}
            onChange={(e) => setForecastCategory(e.target.value as ForecastCategory)}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 text-navy"
          >
            {FORECAST_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setForecastHorizon(h)}
              className={`rounded-xl px-3 py-1.5 font-semibold ${
                forecastHorizonDays === h
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              Next {h} days
            </button>
          ))}
        </div>
      </div>

      <ForecastChart series={forecastSeries} />

      <WhatIfSimulator />
    </PageContainer>
  );
}
