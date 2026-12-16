import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { APP_NAV_GROUPS, resolveAppRouteTitle } from '@/config/appNavigation';

export function Breadcrumbs(): JSX.Element {
  const { pathname } = useLocation();
  const pageTitle = resolveAppRouteTitle(pathname);

  const parentGroup = APP_NAV_GROUPS.find((group) =>
    group.items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)),
  );

  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
      <Link to="/app/dashboard" className="font-medium text-navy-muted hover:text-navy">
        App
      </Link>
      {parentGroup ? (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-navy-muted/60" aria-hidden="true" />
          <span className="font-medium text-navy-muted">{parentGroup.label}</span>
        </>
      ) : null}
      <ChevronRight className="h-3.5 w-3.5 text-navy-muted/60" aria-hidden="true" />
      <span aria-current="page" className="font-semibold text-navy">
        {pageTitle}
      </span>
    </nav>
  );
}
