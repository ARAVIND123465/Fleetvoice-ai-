import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ClockAlert,
  Info,
  Minus,
  Navigation,
  Package,
  Phone,
  PhoneCall,
  ShieldCheck,
  Timer,
  Truck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCountUp, useReducedMotion } from '@/hooks';
import type { KPIIconKey, KPIItemConfig } from '@/types/dashboard.types';
import { cn } from '@/lib/utils';

const KPI_ICONS: Readonly<Record<KPIIconKey, typeof Truck>> = {
  truck: Truck,
  navigation: Navigation,
  users: Users,
  package: Package,
  'check-circle': CheckCircle2,
  'clock-alert': ClockAlert,
  phone: Phone,
  'phone-call': PhoneCall,
  bot: Bot,
  'alert-triangle': AlertTriangle,
  'shield-check': ShieldCheck,
  timer: Timer,
};

interface KPICardProps {
  item: KPIItemConfig;
}

export function KPICard({ item }: KPICardProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [showTooltip, setShowTooltip] = useState(false);

  const animatedValue = useCountUp({
    target: item.value,
    start: true,
    durationMs: 650,
    reducedMotion,
  });

  const Icon = KPI_ICONS[item.icon];
  const maxSpark = Math.max(1, ...item.sparkline);

  return (
    <article
      className={cn(
        'fv-card relative flex flex-col justify-between p-4 transition-transform duration-150',
        !reducedMotion && 'hover:-translate-y-0.5',
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                'grid h-8 w-8 shrink-0 place-items-center rounded-xl',
                item.tone === 'coral' && 'bg-coral-soft text-coral-ink',
                item.tone === 'powder' && 'bg-powder-soft text-navy',
                item.tone === 'success' && 'bg-success-soft text-success',
                item.tone === 'navy' && 'bg-navy text-frost',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-bold text-navy-muted">{item.label}</span>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              aria-label={`Explain metric: ${item.label}`}
              aria-expanded={showTooltip}
              onClick={() => setShowTooltip((prev) => !prev)}
              onBlur={() => setShowTooltip(false)}
              className="grid h-6 w-6 place-items-center rounded-full text-navy-muted transition-colors hover:bg-frost hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {showTooltip ? (
              <div
                role="tooltip"
                className="absolute right-0 top-7 z-30 w-52 rounded-xl border border-navy/15 bg-navy p-2.5 text-[11px] leading-relaxed text-frost shadow-lg"
              >
                {item.tooltip}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="font-display text-2xl font-semibold tracking-tight text-navy sm:text-[28px]">
            {animatedValue}
            {item.unit ? (
              <span className="ml-1 text-sm font-normal text-navy-muted">{item.unit}</span>
            ) : null}
          </div>

          <div aria-hidden="true" className="flex h-6 items-end gap-1">
            {item.sparkline.map((pt, idx) => (
              <span
                key={`${item.id}-sp-${idx}`}
                style={{ height: `${Math.max(22, Math.round((pt / maxSpark) * 100))}%` }}
                className={cn(
                  'w-1.5 rounded-sm',
                  item.tone === 'coral' ? 'bg-coral' : 'bg-powder-deep',
                )}
              />
            ))}
          </div>
        </div>

        <p className="mt-1 text-xs text-navy-muted">{item.description}</p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-navy/10 pt-2.5 text-[11px]">
        <span
          className={cn(
            'inline-flex items-center gap-1 font-semibold',
            item.comparisonDirection === 'up' && 'text-success',
            item.comparisonDirection === 'down' && 'text-coral-deep',
            item.comparisonDirection === 'neutral' && 'text-navy-muted',
          )}
        >
          {item.comparisonDirection === 'up' ? (
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          ) : item.comparisonDirection === 'down' ? (
            <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{item.comparisonLabel}</span>
        </span>

        <Link
          to={item.to}
          className="font-bold text-navy hover:text-coral-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          Open →
        </Link>
      </div>
    </article>
  );
}
