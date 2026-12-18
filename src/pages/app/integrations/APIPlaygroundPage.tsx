import { lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

const APITestingPlayground = lazy(
  () => import('@/components/integrations/api/APITestingPlayground'),
);

export default function APIPlaygroundPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Developer Sandbox`}
        title="Simulated REST API Testing Playground"
        description="Test custom endpoint contracts, headers, JSON bodies, and error scenarios (200/201/400/401/403/404/429/500/Timeout) using local fixture responses only."
        badgeLabel="Zero Real Network Requests"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/integrations/custom"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              API Connector Builder
            </Link>
            <Link
              to="/app/integrations/logs"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              View Sanitized Logs
            </Link>
          </>
        }
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <APITestingPlayground />
      </Suspense>
    </PageContainer>
  );
}
