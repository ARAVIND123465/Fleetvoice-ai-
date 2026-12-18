import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { MaintenancePredictionTable } from '@/components/predictions/maintenance/MaintenancePredictionTable';

export default function MaintenancePredictionPage(): JSX.Element {
  const { activeWorkspace, maintenanceAssessments } = usePredictionAssessment();

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Workshop Intelligence Preview`}
        title="Predictive Maintenance Review Preview"
        description="Deterministic maintenance inspection priorities derived from vehicle mileage, service dates, and open repair logs. Always requires certified mechanic inspection."
        badgeLabel="Inspection Priority Rules Only"
        badgeTone="coral"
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
      <MaintenancePredictionTable items={maintenanceAssessments} />
    </PageContainer>
  );
}
