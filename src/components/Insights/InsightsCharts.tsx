import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { AI_RESOLUTION_DONUT, WEEKLY_CALLS_SAMPLE } from '@/data/insights';

interface WeeklyBarChartProps {
  animate: boolean;
}

export function WeeklyCallsChart({ animate }: WeeklyBarChartProps): JSX.Element {
  return (
    <div
      className="mt-5 h-[210px] w-full"
      role="img"
      aria-label="Illustrative weekly calls bar chart from Monday to Sunday"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[...WEEKLY_CALLS_SAMPLE]}
          margin={{ top: 16, right: 6, left: 6, bottom: 0 }}
        >
          <XAxis
            dataKey="day"
            axisLine={{ stroke: 'var(--fv-line)' }}
            tickLine={false}
            tick={{ fill: 'var(--fv-muted)', fontSize: 12, fontWeight: 600 }}
          />
          <Tooltip
            cursor={{ fill: 'var(--fv-frost)' }}
            contentStyle={{
              backgroundColor: 'var(--fv-surface)',
              border: '1px solid var(--fv-line)',
              borderRadius: '12px',
              color: 'var(--fv-navy)',
              fontSize: '13px',
            }}
            formatter={(value: number) => [`${value} calls (illustrative)`, 'Volume']}
          />
          <Bar
            dataKey="calls"
            radius={[8, 8, 0, 0]}
            isAnimationActive={animate}
            animationDuration={900}
          >
            {WEEKLY_CALLS_SAMPLE.map((entry, idx) => (
              <Cell key={entry.day} fill={idx % 2 === 0 ? 'var(--fv-navy)' : 'var(--fv-powder)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ResolutionDonutChart({ animate }: WeeklyBarChartProps): JSX.Element {
  return (
    <div
      className="h-[164px] w-[164px] shrink-0"
      role="img"
      aria-label="Illustrative donut chart showing 82 percent resolved without a human"
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={[...AI_RESOLUTION_DONUT]}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={72}
            startAngle={90}
            endAngle={-270}
            stroke="none"
            isAnimationActive={animate}
            animationDuration={1100}
          >
            <Cell fill="var(--fv-navy)" />
            <Cell fill="var(--fv-frost)" />
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--fv-surface)',
              border: '1px solid var(--fv-line)',
              borderRadius: '12px',
              color: 'var(--fv-navy)',
              fontSize: '12px',
            }}
            formatter={(value: number) => [`${value}% (illustrative)`, 'Share']}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
