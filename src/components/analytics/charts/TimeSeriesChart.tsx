import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { AnalyticsSeriesPoint } from '@/types/analytics.types';
import { EmptyState } from '@/components/shared/EmptyState';

interface TimeSeriesChartProps {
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

export function TimeSeriesChart({
  title,
  subtitle,
  data,
  primaryLabel,
  secondaryLabel,
}: TimeSeriesChartProps): JSX.Element {
  const reducedMotion = useReducedMotion();

  if (data.length === 0) {
    return (
      <EmptyState
        title={`No time-series data for ${title}`}
        description="Adjust analytics date range or operational filters to inspect trend observations."
      />
    );
  }

  return (
    <figure className="fv-card p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-navy">{title}</h3>
          <p className="text-[11px] text-navy-muted">{subtitle}</p>
        </div>
        <span className="rounded-full bg-powder-soft px-2.5 py-0.5 text-[10px] font-bold text-navy">
          Simulated Workspace Series
        </span>
      </div>

      <div className="h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={[...data]}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
            <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
            <YAxis tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Line
              type="monotone"
              dataKey="primary"
              name={primaryLabel}
              stroke="var(--fv-navy)"
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
              isAnimationActive={!reducedMotion}
            />
            {secondaryLabel ? (
              <Line
                type="monotone"
                dataKey="secondary"
                name={secondaryLabel}
                stroke="var(--fv-coral)"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 3 }}
                isAnimationActive={!reducedMotion}
              />
            ) : null}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="mt-2 text-[11px] text-navy-muted">
        Accessible summary: {data.map((d) => `${d.label}: ${d.primary}`).join(' · ')}
      </figcaption>
    </figure>
  );
}
