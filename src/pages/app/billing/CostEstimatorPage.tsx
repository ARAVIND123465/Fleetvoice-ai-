import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingCostEstimator } from '@/components/billing/estimator/BillingCostEstimator';
import { OperationalSavingsCalculator } from '@/components/billing/estimator/OperationalSavingsCalculator';

export default function CostEstimatorPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Cost Projection`}
        title="Billing & Infrastructure Cost Estimator"
        description="Model expected voice minutes, STT/TTS processing, LLM tokens, workflow runs, and operational time/cost savings safely with editable rates."
        badgeLabel="Illustrative Estimates Only"
        badgeTone="powder"
        actions={
          <Link
            to="/app/billing"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Billing Overview
          </Link>
        }
      />

      <BillingCostEstimator />

      <OperationalSavingsCalculator />
    </PageContainer>
  );
}
