import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { canRoleAccessRoute } from '@/config/permissions';
import { useReducedMotion } from '@/hooks';
import { useAuthStore } from '@/stores/auth.store';
import type { AppNavGroupConfig } from '@/types/navigation.types';
import { cn } from '@/lib/utils';
import { SidebarNavItem } from './SidebarNavItem';

interface SidebarGroupProps {
  group: AppNavGroupConfig;
  collapsed: boolean;
  expanded: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}

export function SidebarGroup({
  group,
  collapsed,
  expanded,
  onToggle,
  onNavigate,
}: SidebarGroupProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const role = useAuthStore((s) => s.user.role);
  const { pathname } = useLocation();

  if (collapsed) {
    return (
      <div className="space-y-1 border-t border-frost/10 pt-2 first:border-t-0 first:pt-0">
        {group.items.map((item) => (
          <SidebarNavItem
            key={item.id}
            item={item}
            collapsed
            allowed={canRoleAccessRoute(role, item.to)}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    );
  }

  const containsActive = group.items.some((item) => item.to === pathname);

  return (
    <div className="space-y-1">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className={cn(
          'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] font-bold uppercase tracking-[0.11em] transition-colors',
          containsActive ? 'text-coral' : 'text-powder/75 hover:text-frost',
        )}
      >
        <span>{group.label}</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 transition-transform duration-200', expanded && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            initial={reducedMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="space-y-0.5 overflow-hidden"
          >
            {group.items.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={false}
                allowed={canRoleAccessRoute(role, item.to)}
                onNavigate={onNavigate}
              />
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
