import type { LucideIcon } from 'lucide-react';

export function PlatformStatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accentCoral = false,
}: {
  label: string;
  value: string | number;
  sublabel: string;
  icon: LucideIcon;
  accentCoral?: boolean;
}): JSX.Element {
  return (
    <div className="fv-card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
          {label}
        </span>
        <span
          className={`grid h-8 w-8 place-items-center rounded-xl ${
            accentCoral ? 'bg-coral-soft text-coral-ink' : 'bg-powder-soft text-navy'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2 font-display text-2xl font-semibold text-navy">{value}</div>
      <p className="mt-0.5 text-[11px] text-navy-muted">{sublabel}</p>
    </div>
  );
}
