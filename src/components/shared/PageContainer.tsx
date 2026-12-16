import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps): JSX.Element {
  return <div className={cn('mx-auto w-full max-w-[1240px] space-y-6', className)}>{children}</div>;
}
