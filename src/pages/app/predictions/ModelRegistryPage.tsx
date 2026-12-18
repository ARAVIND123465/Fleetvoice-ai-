import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ModelEvaluationPanel } from '@/components/predictions/models/ModelEvaluationPanel';
import { ModelRegistryTable } from '@/components/predictions/models/ModelRegistryTable';

export default function ModelRegistryPage(): JSX.Element {
  const { activeWorkspace, models } = usePredictionAssessment();
  const [selectedModelId, setSelectedModelId] = useState(models[0]?.id ?? '');
  const selectedModel = models.find((m) => m.id === selectedModelId) ?? models[0];

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Planned Phase 8 Architecture`}
        title="Predictive Model Registry & Evaluation Preview"
        description="Catalog of planned Phase 8 machine learning model specifications. Zero ML training is executed here and all evaluation metrics display Not Evaluated."
        badgeLabel="Simulation Mode · Not Evaluated"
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

      <ModelRegistryTable
        models={models}
        selectedModelId={selectedModel?.id ?? ''}
        onSelectModel={setSelectedModelId}
      />

      {selectedModel ? <ModelEvaluationPanel model={selectedModel} /> : null}
    </PageContainer>
  );
}
