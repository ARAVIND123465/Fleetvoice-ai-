import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ForecastSeries } from '@/types/prediction.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

export function ForecastChart({ series }: { series: ForecastSeries }): JSX.Element {
  const reducedMotion = useReducedMotion();

  const boundaryLabel =
    series.points.find((p) => p.isForecastStartBoundary)?.dateLabel ?? 'Today (Ref)';

  return (
    <figure className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <strong className="block font-display text-lg font-semibold text-navy">
            {series.category} · {series.horizonDays}-Day Simulated Projection ({series.unit})
          </strong>
          <p className="text-[11px] text-navy-muted">{series.methodologyNote}</p>
        </div>
        <StatusBadge tone="coral">Illustrative Bands · Not Statistical CIs</StatusBadge>
      </div>

      <div className="h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series.points}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
            <XAxis dataKey="dateLabel" tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
            <YAxis tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <ReferenceLine
              x={boundaryLabel}
              stroke="var(--fv-coral)"
              strokeDasharray="3 3"
              label={{
                value: 'Forecast Start',
                position: 'top',
                fill: 'var(--fv-coral-deep)',
                fontSize: 10,
              }}
            />
            <Area
              type="monotone"
              dataKey="illustrativeUpperBound"
              name="Upper Band (Illustrative)"
              stroke="transparent"
              fill="var(--fv-powder)"
              fillOpacity={0.35}
              isAnimationActive={!reducedMotion}
            />
            <Area
              type="monotone"
              dataKey="illustrativeLowerBound"
              name="Lower Band (Illustrative)"
              stroke="transparent"
              fill="var(--fv-frost)"
              fillOpacity={0.8}
              isAnimationActive={!reducedMotion}
            />
            <Line
              type="monotone"
              dataKey="historicalObserved"
              name="Historical Observation (Mock)"
              stroke="var(--fv-navy)"
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
              connectNulls={false}
              isAnimationActive={!reducedMotion}
            />
            <Line
              type="monotone"
              dataKey="simulatedForecast"
              name="Future Forecast (Simulated)"
              stroke="var(--fv-coral)"
              strokeWidth={2.5}
              strokeDasharray="5 4"
              dot={{ r: 3 }}
              connectNulls={false}
              isAnimationActive={!reducedMotion}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="text-[11px] text-navy-muted">
        Accessible summary: {series.points.filter((p) => p.historicalObserved !== null).length}{' '}
        historical fixture observations followed by {series.horizonDays} simulated forecast
        intervals.
      </figcaption>
    </figure>
  );
}
