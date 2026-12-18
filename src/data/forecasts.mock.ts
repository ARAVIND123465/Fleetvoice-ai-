import type {
  ForecastCategory,
  ForecastHorizonDays,
  ForecastPoint,
  ForecastSeries,
} from '@/types/prediction.types';

export const FORECAST_CATEGORIES: ReadonlyArray<ForecastCategory> = [
  'Shipment volume',
  'Voice conversation volume',
  'Incident volume',
  'Warehouse arrival volume',
  'Fleet utilization',
  'Workflow execution volume',
];

const CATEGORY_SEEDS: Readonly<
  Record<
    ForecastCategory,
    { unit: string; baseValue: number; growthPerDay: number; spreadPct: number; wave: number }
  >
> = {
  'Shipment volume': {
    unit: 'shipments/day',
    baseValue: 26,
    growthPerDay: 0.45,
    spreadPct: 0.14,
    wave: 3,
  },
  'Voice conversation volume': {
    unit: 'calls/day',
    baseValue: 74,
    growthPerDay: 1.1,
    spreadPct: 0.16,
    wave: 6,
  },
  'Incident volume': {
    unit: 'exceptions/day',
    baseValue: 6,
    growthPerDay: -0.04,
    spreadPct: 0.25,
    wave: 1.5,
  },
  'Warehouse arrival volume': {
    unit: 'arrivals/day',
    baseValue: 18,
    growthPerDay: 0.3,
    spreadPct: 0.15,
    wave: 2.5,
  },
  'Fleet utilization': {
    unit: '% utilization',
    baseValue: 76,
    growthPerDay: 0.22,
    spreadPct: 0.08,
    wave: 4,
  },
  'Workflow execution volume': {
    unit: 'runs/day',
    baseValue: 32,
    growthPerDay: 0.85,
    spreadPct: 0.18,
    wave: 4,
  },
};

const WORKSPACE_SCALE: Readonly<Record<string, number>> = {
  'ws-primary': 1,
  'ws-west-freight': 1.25,
  'ws-coldchain': 0.65,
};

export function buildDeterministicForecastSeries(
  workspaceId: string,
  category: ForecastCategory,
  horizonDays: ForecastHorizonDays,
): ForecastSeries {
  const seed = CATEGORY_SEEDS[category];
  const scale = WORKSPACE_SCALE[workspaceId] ?? 0.9;
  const clampPct = category === 'Fleet utilization';
  const points: ForecastPoint[] = [];

  // 7 historical mock observations followed by N future simulated points
  for (let i = -6; i <= 0; i += 1) {
    const waveOffset = Math.round(Math.sin(i + 2) * seed.wave * scale);
    const raw = Math.max(
      1,
      Math.round(seed.baseValue * scale + i * seed.growthPerDay * scale + waveOffset),
    );
    const observed = clampPct ? Math.min(96, raw) : raw;

    points.push({
      dateLabel: i === 0 ? 'Today (Ref)' : `D${i}`,
      historicalObserved: observed,
      simulatedForecast: i === 0 ? observed : null,
      illustrativeLowerBound: i === 0 ? observed : null,
      illustrativeUpperBound: i === 0 ? observed : null,
      isForecastStartBoundary: i === 0,
    });
  }

  for (let d = 1; d <= horizonDays; d += 1) {
    const waveOffset = Math.round(Math.cos(d * 0.7) * seed.wave * 0.8 * scale);
    const rawCenter = Math.max(
      1,
      Math.round(seed.baseValue * scale + d * seed.growthPerDay * scale + waveOffset),
    );
    const center = clampPct ? Math.min(95, rawCenter) : rawCenter;
    const band = Math.max(1, Math.round(center * (seed.spreadPct + (d / horizonDays) * 0.08)));

    points.push({
      dateLabel: `+${d}d (Sim)`,
      historicalObserved: null,
      simulatedForecast: center,
      illustrativeLowerBound: clampPct ? Math.max(40, center - band) : Math.max(0, center - band),
      illustrativeUpperBound: clampPct ? Math.min(100, center + band) : center + band,
    });
  }

  return {
    id: `FC-${workspaceId}-${category.replace(/\s+/g, '-').toLowerCase()}-${horizonDays}`,
    workspaceId,
    category,
    horizonDays,
    unit: seed.unit,
    methodologyNote:
      'Deterministic trend + illustrative band projection from workspace fixtures. Does not represent statistical confidence intervals or trained time-series inference.',
    points,
  };
}
