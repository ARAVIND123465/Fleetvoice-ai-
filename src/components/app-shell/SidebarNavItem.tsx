import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  CreditCard,
  FileText,
  LayoutDashboard,
  Lock,
  MapPin,
  MessageSquare,
  Package,
  PhoneCall,
  Plug,
  Route,
  Settings,
  ShieldCheck,
  TrendingUp,
  Truck,
  UserCog,
  Users,
  Workflow,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { AppNavIconKey, AppNavItemConfig } from '@/types/navigation.types';
import { cn } from '@/lib/utils';

interface SidebarNavItemProps {
  item: AppNavItemConfig;
  collapsed: boolean;
  allowed: boolean;
  onNavigate?: () => void;
}

export function AppNavIcon({
  icon,
  className,
}: {
  icon: AppNavIconKey;
  className?: string;
}): JSX.Element {
  const cls = cn('h-4 w-4 shrink-0', className);
  switch (icon) {
    case 'layout-dashboard':
      return <LayoutDashboard className={cls} aria-hidden="true" />;
    case 'bot':
      return <Bot className={cls} aria-hidden="true" />;
    case 'phone-call':
      return <PhoneCall className={cls} aria-hidden="true" />;
    case 'message-square':
      return <MessageSquare className={cls} aria-hidden="true" />;
    case 'truck':
      return <Truck className={cls} aria-hidden="true" />;
    case 'users':
      return <Users className={cls} aria-hidden="true" />;
    case 'package':
      return <Package className={cls} aria-hidden="true" />;
    case 'route':
      return <Route className={cls} aria-hidden="true" />;
    case 'building-2':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'map-pin':
      return <MapPin className={cls} aria-hidden="true" />;
    case 'alert-triangle':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'workflow':
      return <Workflow className={cls} aria-hidden="true" />;
    case 'book-open':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'shield-check':
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case 'bar-chart-3':
      return <BarChart3 className={cls} aria-hidden="true" />;
    case 'trending-up':
      return <TrendingUp className={cls} aria-hidden="true" />;
    case 'plug':
      return <Plug className={cls} aria-hidden="true" />;
    case 'user-cog':
      return <UserCog className={cls} aria-hidden="true" />;
    case 'credit-card':
      return <CreditCard className={cls} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={cls} aria-hidden="true" />;
    case 'settings':
      return <Settings className={cls} aria-hidden="true" />;
  }
}

export function SidebarNavItem({
  item,
  collapsed,
  allowed,
  onNavigate,
}: SidebarNavItemProps): JSX.Element {
  if (!allowed) {
    return (
      <div
        title={collapsed ? `${item.label} (Restricted for role)` : undefined}
        aria-disabled="true"
        className={cn(
          'flex min-h-[38px] cursor-not-allowed items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-frost/40',
          collapsed && 'justify-center px-0',
        )}
      >
        <AppNavIcon icon={item.icon} className="opacity-50" />
        {!collapsed ? (
          <>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            <Lock className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-powder font-semibold text-navy shadow-sm'
            : 'text-frost/80 hover:bg-surface/10 hover:text-frost',
        )
      }
    >
      {({ isActive }) => (
        <>
          <AppNavIcon
            icon={item.icon}
            className={isActive ? 'text-navy' : 'text-powder group-hover:text-frost'}
          />
          {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
          {isActive && !collapsed ? (
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />
          ) : null}
        </>
      )}
    </NavLink>
  );
}
