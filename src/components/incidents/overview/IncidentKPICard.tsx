import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StatusTone } from '@/components/shared/StatusBadge';

interface IncidentKPICardProps {
  label: string;
  value: string | number;
  caption: string;
  icon: LucideIcon;
  tone?: StatusTone;
  to?: string;
}

export function IncidentKPICard({
  label,
  value,
  caption,
  icon: Icon,
  tone = 'powder',
  to,
}: IncidentKPICardProps): JSX.Element {
  const iconStyle =
    tone === 'coral'
      ? 'bg-coral-soft text-coral-ink'
      : tone === 'success'
        ? 'bg-success-soft text-success'
        : tone === 'navy'
          ? 'bg-navy text-frost'
          : 'bg-powder-soft text-navy';

  const body = (
    <div className="fv-card flex h-full flex-col justify-between gap-2 p-4 text-xs transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span className="font-bold uppercase tracking-wider text-navy-muted">{label}</span>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${iconStyle}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div>
        <strong className="font-display text-2xl font-semibold text-navy">{value}</strong>
        <p className="mt-0.5 text-[11px] text-navy-muted">{caption}</p>
      </div>
    </div>
  );

  return to ? <Link to={to}>{body}</Link> : body;
}
