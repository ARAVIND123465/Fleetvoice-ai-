import { Eye, PlusCircle } from 'lucide-react';
import type { AgentTemplate } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface AgentTemplateCardProps {
  template: AgentTemplate;
  onPreview: (template: AgentTemplate) => void;
  onUseTemplate: (template: AgentTemplate) => void;
}

export function AgentTemplateCard({
  template,
  onPreview,
  onUseTemplate,
}: AgentTemplateCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge tone="powder">{template.category}</StatusBadge>
          <span className="text-[11px] font-semibold text-navy-muted">
            {template.recommendedConfig.enabledToolIds.length} tools
          </span>
        </div>

        <h2 className="mt-3 font-display text-xl font-semibold text-navy">{template.name}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-navy-muted">{template.description}</p>

        <div className="mt-3 rounded-xl border border-navy/10 bg-frost/70 p-3 text-xs">
          <strong className="block text-navy">Business Purpose</strong>
          <p className="mt-0.5 text-navy-muted">{template.businessPurpose}</p>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {template.recommendedConfig.voice.supportedLanguages.map((lang) => (
            <span
              key={lang}
              className="rounded-md border border-navy/10 bg-surface px-2 py-0.5 text-[10px] font-semibold text-navy"
            >
              {lang}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-navy/10 pt-3">
        <button
          type="button"
          onClick={() => onPreview(template)}
          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-bold text-navy hover:bg-powder-soft"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Preview
        </button>
        <button
          type="button"
          onClick={() => onUseTemplate(template)}
          className="btn-primary flex-1 gap-1.5 text-xs"
        >
          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Use Template
        </button>
      </div>
    </article>
  );
}
