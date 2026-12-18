import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { KNOWLEDGE_SOURCE_CARDS } from '@/data/knowledgeBases.mock';
import { StatusBadge } from '@/components/shared/StatusBadge';

const EXTERNAL_SYNC_PREVIEWS = [
  'Google Drive Documents',
  'OneDrive Corporate Folders',
  'Notion Operations Wiki',
  'S3 Cloud Storage Buckets',
  'External Policy REST APIs',
  'MCP Server Resources',
] as const;

export function KnowledgeSourceCards(): JSX.Element {
  return (
    <section className="space-y-4 text-xs">
      <div>
        <strong className="font-display text-base font-semibold text-navy">
          Supported Knowledge Source Types (Frontend Simulation)
        </strong>
        <p className="text-[11px] text-navy-muted">
          Website URLs and document extraction formats remain preview configurations in
          frontend-only mode — no external sites are crawled.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {KNOWLEDGE_SOURCE_CARDS.map((card) => (
          <div key={card.type} className="fv-card flex flex-col justify-between gap-2 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <strong className="text-navy">{card.type}</strong>
              <StatusBadge tone={card.isPreviewOnly ? 'powder' : 'success'}>
                {card.badge}
              </StatusBadge>
            </div>
            <p className="text-[11px] leading-snug text-navy-muted">{card.description}</p>
          </div>
        ))}
      </div>

      <div className="fv-card space-y-2.5 border-navy/15 bg-powder-soft/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="inline-flex items-center gap-1.5 text-navy">
            <ShieldAlert className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
            Planned External Sync Connectors (Untrusted Drafts Until Reviewed)
          </strong>
          <Link
            to="/app/integrations/marketplace"
            className="inline-flex items-center gap-1 font-semibold text-coral-deep hover:underline"
          >
            Configure Connectors in Marketplace
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EXTERNAL_SYNC_PREVIEWS.map((src) => (
            <span
              key={src}
              className="rounded-lg border border-navy/10 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy"
            >
              {src} (Preview)
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
