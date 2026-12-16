import { useState, type MouseEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
}

export function TiltCard({ children, className }: TiltCardProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState<{ rotateX: number; rotateY: number }>({
    rotateX: 0,
    rotateY: 0,
  });

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>): void => {
    if (reducedMotion || window.innerWidth <= 860) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -y * 8, rotateY: x * 8 });
  };

  const handleMouseLeave = (): void => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={
        reducedMotion
          ? undefined
          : {
              rotateX: tilt.rotateX,
              rotateY: tilt.rotateY,
              y: tilt.rotateX !== 0 || tilt.rotateY !== 0 ? -3 : 0,
            }
      }
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      style={reducedMotion ? undefined : { transformPerspective: 750 }}
      className={cn(
        'fv-card transition-shadow duration-300 hover:shadow-[0_24px_48px_rgba(11,20,38,0.14)]',
        className,
      )}
    >
      {children}
    </motion.div>
  );
}
