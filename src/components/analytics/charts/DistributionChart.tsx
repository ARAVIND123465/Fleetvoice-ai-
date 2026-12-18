import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EmptyState } from '@/components/shared/EmptyState';

export interface DistributionSlice {
  label: string;
  value: number;
}

const CHART_COLORS = [
  'var(--fv-navy)',
  'var(--fv-powder-deep)',
  'var(--fv-coral)',
  'var(--fv-success)',
  'var(--fv-navy-mid)',
] as const;

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

export function DistributionChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle: string;
  data: ReadonlyArray<DistributionSlice>;
}): JSX.Element {
  const reducedMotion = useReducedMotion();
  const nonZero = data.filter((d) => d.value > 0);

  if (nonZero.length === 0) {
    return (
      <EmptyState
        title={`No distribution records for ${title}`}
        description="Selected workspace filters returned zero valid entries."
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
          <PieChart>
            <Pie
              data={[...nonZero]}
              dataKey="value"
              nameKey="label"
              innerRadius={48}
              outerRadius={82}
              paddingAngle={3}
              isAnimationActive={!reducedMotion}
            >
              {nonZero.map((entry, idx) => (
                <Cell key={entry.label} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="mt-2 text-[11px] text-navy-muted">
        Accessible summary: {nonZero.map((s) => `${s.label} (${s.value})`).join(', ')}.
      </figcaption>
    </figure>
  );
}
