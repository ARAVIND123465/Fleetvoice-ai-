import type { ModelRegistryEntry } from '@/types/model.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ModelRegistryTable({
  models,
  selectedModelId,
  onSelectModel,
}: {
  models: ReadonlyArray<ModelRegistryEntry>;
  selectedModelId: string;
  onSelectModel: (id: string) => void;
}): JSX.Element {
  return (
    <div className="fv-card overflow-hidden text-xs">
      <div className="border-b border-navy/10 bg-frost/60 px-5 py-3 text-navy">
        <strong>ML Pipeline Architecture Notice:</strong> No actual Random Forest, XGBoost, PyTorch,
        or TensorFlow models have been trained or deployed in frontend mode. Evaluation metrics
        explicitly report <strong>Not Evaluated</strong>.
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
              <th className="px-4 py-3 font-semibold">Planned Model &amp; Category</th>
              <th className="px-4 py-3 font-semibold">Planned Algorithm</th>
              <th className="px-4 py-3 font-semibold">Target Variable &amp; Dataset</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Evaluation Summary</th>
              <th className="px-4 py-3 text-right font-semibold">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {models.map((m) => (
              <tr
                key={m.id}
                className={m.id === selectedModelId ? 'bg-powder-soft/35' : 'hover:bg-frost/50'}
              >
                <td className="px-4 py-3">
                  <strong className="block text-navy">{m.name}</strong>
                  <span className="text-[11px] text-navy-muted">
                    {m.category} · {m.version}
                  </span>
                </td>
                <td className="px-4 py-3 text-navy">{m.plannedAlgorithm}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-navy-muted">
                  <span className="block text-navy">{m.targetVariable}</span>
                  <span>{m.trainingDatasetPlaceholder}</span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge tone={m.status === 'Ready for review' ? 'success' : 'powder'}>
                    {m.status}
                  </StatusBadge>
                </td>
                <td className="px-4 py-3 font-semibold text-coral-deep">
                  {m.evaluationPlaceholderSummary}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectModel(m.id)}
                    className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                  >
                    Evaluation Spec
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
