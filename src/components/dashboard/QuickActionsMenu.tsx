import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { QUICK_ACTIONS_LIST } from '@/data/dashboard.mock';
import { cn } from '@/lib/utils';

export function QuickActionsMenu(): JSX.Element {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="btn-primary min-h-[40px] gap-2 px-4 py-2 text-xs"
      >
        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Quick Actions</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 transition-transform duration-150', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Control tower quick actions"
          className="absolute right-0 top-[calc(100%+8px)] z-40 w-[290px] rounded-2xl border border-navy/15 bg-surface p-2 text-navy shadow-2xl"
        >
          <div className="border-b border-navy/10 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            Navigate to Operations Modules
          </div>
          <div className="mt-1 space-y-0.5">
            {QUICK_ACTIONS_LIST.map((action) => (
              <button
                key={action.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate(action.to);
                }}
                className="block w-full rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-powder-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
              >
                <strong className="block text-xs font-bold text-navy">{action.label}</strong>
                <span className="block text-[11px] text-navy-muted">{action.description}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
