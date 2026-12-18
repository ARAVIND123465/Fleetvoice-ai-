import { Copy, Eye, ShieldCheck } from 'lucide-react';
import type { WorkflowTemplate } from '@/types/workflow.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WorkflowTemplateCardProps {
  template: WorkflowTemplate;
  onPreview: (template: WorkflowTemplate) => void;
  onUseTemplate: (template: WorkflowTemplate) => void;
}

export function WorkflowTemplateCard({
  template,
  onPreview,
  onUseTemplate,
}: WorkflowTemplateCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge tone="powder">{template.category}</StatusBadge>
          <span className="font-mono text-[10px] font-bold text-navy-muted">
            {template.nodes.length} nodes
          </span>
        </div>

        <h3 className="font-display text-lg font-semibold text-navy">{template.name}</h3>
        <p className="leading-relaxed text-navy-muted">{template.description}</p>

        <div className="space-y-1 rounded-xl border border-navy/10 bg-frost/60 p-3">
          <div>
            <strong className="text-navy">Trigger:</strong> {template.triggerType}
          </div>
          <div>
            <strong className="text-navy">Integrations:</strong>{' '}
            {template.requiredIntegrations.join(', ')}
          </div>
          <div className="flex items-start gap-1 text-coral-ink">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{template.approvalRequirements[0]}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-navy/10 pt-3">
        <button
          type="button"
          onClick={() => onPreview(template)}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Preview Graph
        </button>
        <button
          type="button"
          onClick={() => onUseTemplate(template)}
          className="btn-primary min-h-[34px] flex-1 gap-1.5 text-xs"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Clone as Editable Draft
        </button>
      </div>
    </article>
  );
}
