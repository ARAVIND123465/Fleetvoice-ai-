import { Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useDocumentTitle, useReducedMotion } from '@/hooks';
import { canPlatformRoleAccessRoute } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PlatformAccessDenied } from '@/components/superadmin/PlatformGuard';
import { SuperAdminSidebar } from '@/components/superadmin/SuperAdminSidebar';
import { SuperAdminTopbar } from '@/components/superadmin/SuperAdminTopbar';

function resolvePlatformTitle(pathname: string): string {
  if (pathname === '/superadmin/dashboard') return 'Platform Operations Dashboard';
  if (pathname === '/superadmin/organizations') return 'Organizations Directory';
  if (pathname.startsWith('/superadmin/organizations/')) return 'Organization Account Summary';
  if (pathname === '/superadmin/users') return 'Platform Users';
  if (pathname.startsWith('/superadmin/users/')) return 'Platform User Profile';
  if (pathname === '/superadmin/subscriptions') return 'Subscriptions Management';
  if (pathname === '/superadmin/plans') return 'Plan Tiers & Versioning';
  if (pathname === '/superadmin/billing') return 'Platform Billing & Invoices';
  if (pathname === '/superadmin/usage') return 'Platform Usage Telemetry';
  if (pathname === '/superadmin/voice-ai') return 'Voice AI Infrastructure Ops';
  if (pathname === '/superadmin/workflows') return 'Workflow Runtime Ops';
  if (pathname === '/superadmin/integrations') return 'Connector & Webhook Health';
  if (pathname === '/superadmin/models') return 'AI Model Configurations';
  if (pathname === '/superadmin/support') return 'Customer Support Desk';
  if (pathname.startsWith('/superadmin/support/')) return 'Support Ticket Workspace';
  if (pathname === '/superadmin/system-health') return 'Platform System Health';
  if (pathname === '/superadmin/incidents') return 'Platform Incidents';
  if (pathname === '/superadmin/feature-flags') return 'Feature Flags & Rollouts';
  if (pathname === '/superadmin/announcements') return 'Workspace Announcements';
  if (pathname === '/superadmin/audit-logs') return 'Platform Admin Audit Logs';
  if (pathname === '/superadmin/security') return 'Platform Security Controls';
  if (pathname === '/superadmin/settings') return 'Platform Global Settings';
  return 'FleetVoice Control Portal';
}

/**
 * Dedicated internal platform shell completely separate from customer `AppLayout`
 * and customer `useAuthStore`. Authentication state here lives exclusively in `useSuperAdminStore`.
 */
export function SuperAdminLayout(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPlatformAuthenticated = useSuperAdminStore((s) => s.isPlatformAuthenticated);
  const role = useSuperAdminStore((s) => s.platformSession.role);

  const pageTitle = resolvePlatformTitle(location.pathname);
  useDocumentTitle(`${pageTitle} | Platform Control`);

  if (!isPlatformAuthenticated) {
    return <Navigate to="/superadmin/login" state={{ from: location.pathname }} replace />;
  }

  const allowed = canPlatformRoleAccessRoute(role, location.pathname);

  return (
    <div className="flex min-h-screen bg-frost text-navy">
      <a
        href="#superadmin-main-content"
        className="fixed -top-32 left-4 z-50 rounded-[10px] bg-navy px-4 py-3 text-sm font-semibold text-surface shadow-xl transition-[top] duration-150 focus:top-3"
      >
        Skip to platform workspace
      </a>

      <SuperAdminSidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <SuperAdminTopbar pageTitle={pageTitle} onOpenMobileMenu={() => setMobileOpen(true)} />

        <main id="superadmin-main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <ErrorBoundary
            fallback={
              <div className="fv-card text-sm text-navy">
                Unable to render this platform module. Select another panel from the navigation.
              </div>
            }
          >
            <Suspense fallback={<LoadingSkeleton />}>
              {allowed ? (
                <motion.div
                  key={location.pathname}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Outlet />
                </motion.div>
              ) : (
                <PlatformAccessDenied areaName={pageTitle} />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
