import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

interface CallKPICardProps {
  label: string;
  value: string | number;
  sublabel: string;
  tone?: StatusTone;
}

export function CallKPICard({
  label,
  value,
  sublabel,
  tone = 'powder',
}: CallKPICardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
          {label}
        </span>
        <StatusBadge tone={tone}>Sim</StatusBadge>
      </div>
      <strong className="mt-2 font-display text-2xl font-semibold text-navy">{value}</strong>
      <span className="mt-1 text-[11px] text-navy-muted">{sublabel}</span>
    </article>
  );
}
