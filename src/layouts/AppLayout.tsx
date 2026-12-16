import { Suspense, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { resolveAppRouteTitle } from '@/config/appNavigation';
import { canRoleAccessRoute } from '@/config/permissions';
import { useDocumentTitle, useReducedMotion } from '@/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { AppSidebar } from '@/components/app-shell/AppSidebar';
import { AppTopbar } from '@/components/app-shell/AppTopbar';
import { CommandPalette } from '@/components/app-shell/CommandPalette';
import { MobileSidebar } from '@/components/app-shell/MobileSidebar';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PermissionDenied } from '@/components/shared/PermissionDenied';

/**
 * NOTE: Frontend authentication, onboarding, and role-permission guards here
 * are UX flow helpers only and are NOT real security controls.
 */
export function AppLayout(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const location = useLocation();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const role = useAuthStore((s) => s.user.role);
  const isCompleted = useOnboardingStore((s) => s.isCompleted);
  const getEarliestIncompleteRoute = useOnboardingStore((s) => s.getEarliestIncompleteRoute);
  const syncFromOnboarding = useWorkspaceStore((s) => s.syncFromOnboarding);

  const pageTitle = resolveAppRouteTitle(location.pathname);
  useDocumentTitle(pageTitle);

  useEffect(() => {
    syncFromOnboarding();
  }, [syncFromOnboarding]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isCompleted) {
    return <Navigate to={getEarliestIncompleteRoute()} replace />;
  }

  const allowed = canRoleAccessRoute(role, location.pathname);

  return (
    <div className="flex min-h-screen bg-frost text-navy">
      <a
        href="#app-main-content"
        className="fixed -top-32 left-4 z-50 rounded-[10px] bg-navy px-4 py-3 text-sm font-semibold text-surface shadow-xl transition-[top] duration-150 focus:top-3"
      >
        Skip to workspace content
      </a>

      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar />

        <main id="app-main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <ErrorBoundary
            fallback={
              <div className="fv-card text-sm text-navy">
                Unable to render this workspace view. Refresh or choose another module from the
                sidebar.
              </div>
            }
          >
            <Suspense fallback={<LoadingSkeleton />}>
              {allowed ? (
                <motion.div
                  key={location.pathname}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Outlet />
                </motion.div>
              ) : (
                <PermissionDenied moduleName={pageTitle} />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
