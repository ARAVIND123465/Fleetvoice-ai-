import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/utils';

interface VehicleKPICardProps {
  label: string;
  value: string | number;
  caption: string;
  icon: LucideIcon;
  tone?: 'default' | 'coral' | 'success' | 'navy';
}

export function VehicleKPICard({
  label,
  value,
  caption,
  icon: Icon,
  tone = 'default',
}: VehicleKPICardProps): JSX.Element {
  const reduced = useReducedMotion();

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'fv-card flex flex-col justify-between p-4',
        tone === 'coral' && 'border-coral-deep/25 bg-coral-soft/20',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-navy-muted">
          {label}
        </span>
        <span
          className={cn(
            'grid h-8 w-8 shrink-0 place-items-center rounded-xl',
            tone === 'coral' && 'bg-coral-soft text-coral-ink',
            tone === 'success' && 'bg-success-soft text-success',
            tone === 'navy' && 'bg-navy text-frost',
            tone === 'default' && 'bg-powder-soft text-navy',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2 font-display text-2xl font-semibold text-navy">{value}</div>
      <p className="mt-1 text-xs text-navy-muted">{caption}</p>
    </motion.div>
  );
}
