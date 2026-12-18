import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { WarehousePredictionTable } from '@/components/predictions/warehouse/WarehousePredictionTable';

export default function WarehousePredictionPage(): JSX.Element {
  const { activeWorkspace, warehouseAssessments } = usePredictionAssessment();

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Dock Queue Risk`}
        title="Warehouse Congestion & Waiting Prediction"
        description="Rule-based depot congestion risk and simulated wait ranges calculated from queue logs, arrival volume, and warehouse status."
        badgeLabel="Simulation Mode · Non-Predictive"
        badgeTone="powder"
        actions={
          <Link
            to="/app/predictions"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Predictive Hub
          </Link>
        }
      />
      <WarehousePredictionTable items={warehouseAssessments} />
    </PageContainer>
  );
}
