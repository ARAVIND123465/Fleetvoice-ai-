import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PredictiveIntelligenceDashboard } from '@/components/predictions/dashboard/PredictiveIntelligenceDashboard';

export default function PredictionsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Predictive Intelligence`}
        title="Predictive AI & Risk Intelligence"
        description="Deterministic risk assessments, warehouse queue pressure, maintenance priority checks, and operational forecasts evaluated locally over mock data."
        badgeLabel="Simulation Mode · No Trained ML Models"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/analytics"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Executive Analytics
            </Link>
            <Link
              to="/app/predictions/forecasts"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              Forecasts &amp; What-If Simulator
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />
      <PredictiveIntelligenceDashboard />
    </PageContainer>
  );
}
