import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] text-xs font-semibold uppercase tracking-[0.08em] transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'btn-primary border border-transparent',
        outline:
          'border border-navy/15 bg-surface text-navy hover:-translate-y-0.5 hover:shadow-lg',
        ghost: 'border border-navy/20 bg-surface/85 text-navy hover:bg-surface rounded-full',
        light:
          'border border-transparent bg-frost text-navy hover:-translate-y-0.5 hover:shadow-lg',
      },
      size: {
        default: 'px-5 py-2.5',
        sm: 'px-4 py-2 text-[13px] normal-case tracking-normal rounded-full',
        icon: 'h-11 w-11 p-0',
      },
    },
    defaultVariants: {
      variant: 'outline',
      size: 'default',
    },
  },
);
