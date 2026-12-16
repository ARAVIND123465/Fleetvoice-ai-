import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks';

interface ProgressBarProps {
  percentage: number;
  label?: string;
}

export function ProgressBar({
  percentage,
  label = 'Onboarding progress',
}: ProgressBarProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-navy-muted">
        <span>{label}</span>
        <span className="font-bold text-navy">{clamped}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="h-2 w-full overflow-hidden rounded-full bg-navy/10"
      >
        <motion.div
          initial={false}
          animate={{ width: `${clamped}%` }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-navy via-navy-mid to-coral"
        />
      </div>
    </div>
  );
}
