import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { AnalyticsSeriesPoint } from '@/types/analytics.types';
import { EmptyState } from '@/components/shared/EmptyState';

interface PerformanceComparisonChartProps {
  title: string;
  subtitle: string;
  data: ReadonlyArray<AnalyticsSeriesPoint>;
  primaryLabel: string;
  secondaryLabel?: string;
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

export function PerformanceComparisonChart({
  title,
  subtitle,
  data,
  primaryLabel,
  secondaryLabel,
}: PerformanceComparisonChartProps): JSX.Element {
  const reducedMotion = useReducedMotion();

  if (data.length === 0) {
    return (
      <EmptyState
        title={`No comparison bars for ${title}`}
        description="Widen active filters or switch workspace to inspect comparative volume."
      />
    );
  }

  return (
    <figure className="fv-card p-5">
      <div className="mb-3">
        <h3 className="font-display text-base font-semibold text-navy">{title}</h3>
        <p className="text-[11px] text-navy-muted">{subtitle}</p>
      </div>

      <div className="h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[...data]}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
            <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
            <YAxis tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar
              dataKey="primary"
              name={primaryLabel}
              fill="var(--fv-navy)"
              radius={[6, 6, 0, 0]}
              isAnimationActive={!reducedMotion}
            />
            {secondaryLabel ? (
              <Bar
                dataKey="secondary"
                name={secondaryLabel}
                fill="var(--fv-powder-deep)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={!reducedMotion}
              />
            ) : null}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="mt-2 text-[11px] text-navy-muted">
        Accessible summary: {data.map((d) => `${d.label}: ${d.primary}`).join(' | ')}
      </figcaption>
    </figure>
  );
}
