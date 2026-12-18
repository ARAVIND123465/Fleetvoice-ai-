import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { DocumentProcessingJob } from '@/types/document.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface DocumentProcessingTimelineProps {
  job: DocumentProcessingJob;
  onRetryJob: (documentId: string) => void;
}

export function DocumentProcessingTimeline({
  job,
  onRetryJob,
}: DocumentProcessingTimelineProps): JSX.Element {
  const reducedMotion = useReducedMotion();

  return (
    <section
      aria-label={`Simulated processing pipeline for ${job.documentName}`}
      className="fv-card space-y-4 p-5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <strong className="font-display text-base font-semibold text-navy">
            {job.documentName}
          </strong>
          <p className="font-mono text-[11px] text-navy-muted">
            {job.id} · Started {job.startedAt} · Overall {job.overallProgressPct}%
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            tone={
              job.currentStatus === 'Ready'
                ? 'success'
                : job.currentStatus === 'Failed'
                  ? 'coral'
                  : 'powder'
            }
          >
            {job.currentStatus}
          </StatusBadge>
          {job.currentStatus === 'Failed' ? (
            <button
              type="button"
              onClick={() => onRetryJob(job.documentId)}
              className="inline-flex items-center gap-1 rounded-xl bg-navy px-3 py-1.5 font-semibold text-frost hover:bg-navy-mid"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Failed Stage
            </button>
          ) : null}
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-frost">
        <div
          className={`h-full rounded-full ${
            job.currentStatus === 'Failed'
              ? 'bg-coral'
              : job.currentStatus === 'Ready'
                ? 'bg-success'
                : 'bg-navy'
          } ${reducedMotion ? '' : 'transition-all duration-300'}`}
          style={{ width: `${job.overallProgressPct}%` }}
        />
      </div>

      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {job.stages.map((stage) => (
          <li
            key={stage.stageIndex}
            className={`rounded-xl border p-3 ${
              stage.status === 'Failed'
                ? 'border-coral-deep/40 bg-coral-soft/45'
                : stage.status === 'Completed'
                  ? 'border-success/25 bg-success-soft/35'
                  : 'border-navy/10 bg-frost/65'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                {stage.status === 'Completed' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                ) : stage.status === 'Failed' ? (
                  <XCircle className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-navy-muted" aria-hidden="true" />
                )}
                {stage.stageIndex}. {stage.name}
              </span>
              <span className="font-mono text-[10px] text-navy-muted">
                {stage.durationMs > 0 ? `${stage.durationMs}ms` : stage.status}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-navy-muted">{stage.detailNote}</p>
            {stage.errorMessage ? (
              <p className="mt-1 text-[11px] font-semibold text-coral-ink">{stage.errorMessage}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
