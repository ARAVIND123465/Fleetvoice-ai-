import { Link } from 'react-router-dom';
import { CheckCircle2, Layers } from 'lucide-react';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';
import { PageContainer } from './PageContainer';
import { PageHeader } from './PageHeader';
import { StatusBadge } from './StatusBadge';

interface ModulePreviewProps {
  eyebrow: string;
  title: string;
  purpose: string;
  plannedCapabilities: ReadonlyArray<string>;
  highlights?: ReadonlyArray<{ label: string; value: string }>;
}

export function ModulePreview({
  eyebrow,
  title,
  purpose,
  plannedCapabilities,
  highlights,
}: ModulePreviewProps): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer>
      <PageHeader
        eyebrow={`${eyebrow} · ${activeWorkspace.workspaceName}`}
        title={title}
        description={purpose}
        badgeLabel="Development Preview"
        badgeTone="coral"
        actions={
          <Link to="/demo" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
            Explore Product Demo
          </Link>
        }
      />

      {highlights && highlights.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {highlights.map((item) => (
            <div key={item.label} className="fv-card p-5">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                {item.label}
              </span>
              <div className="mt-1.5 font-display text-2xl font-semibold text-navy">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="fv-card">
          <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
            <h2 className="font-display text-xl font-semibold text-navy">Planned capabilities</h2>
            <StatusBadge tone="powder">Scoped to {activeWorkspace.organizationName}</StatusBadge>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-navy">
            {plannedCapabilities.map((cap) => (
              <li key={cap} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep"
                  aria-hidden="true"
                />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fv-card flex flex-col justify-between bg-frost/60">
          <div>
            <div className="flex items-center gap-2 text-navy">
              <Layers className="h-4 w-4 text-coral-deep" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">Module Status</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-navy-muted">
              This route is part of the Task 07 internal application shell. Full operational data
              tables, live telephony streams, and backend mutations will be connected in upcoming
              tasks.
            </p>
          </div>
          <div className="mt-5 rounded-xl border border-navy/10 bg-surface p-3 text-xs text-navy-muted">
            Active simulated workspace:{' '}
            <strong className="text-navy">{activeWorkspace.workspaceName}</strong> (
            {activeWorkspace.plan})
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
