import { useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import type {
  SynchronizationConfiguration,
  SynchronizationJob,
  SyncMode,
  SyncTargetEntity,
} from '@/types/integration.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface SynchronizationSettingsProps {
  config: SynchronizationConfiguration;
  syncJobs: ReadonlyArray<SynchronizationJob>;
  onSaveConfig: (next: SynchronizationConfiguration) => void;
  onRunSyncPreview: () => void;
}

export function SynchronizationSettings({
  config,
  syncJobs,
  onSaveConfig,
  onRunSyncPreview,
}: SynchronizationSettingsProps): JSX.Element {
  const [draft, setDraft] = useState<SynchronizationConfiguration>(config);
  const [savedNotice, setSavedNotice] = useState(false);

  return (
    <div className="fv-card space-y-5 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <strong className="font-display text-base font-semibold text-navy">
            Synchronization Configuration (Frontend Preview)
          </strong>
          <p className="text-[11px] text-navy-muted">
            Preview staged record updates safely — verified business records are never overwritten
            silently.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunSyncPreview}
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3 py-2 font-semibold text-frost hover:bg-navy-mid"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Run Sync Preview
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Synchronization Mode</span>
          <select
            value={draft.mode}
            onChange={(e) => setDraft({ ...draft, mode: e.target.value as SyncMode })}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="Manual">Manual</option>
            <option value="Scheduled">Scheduled (Preview only)</option>
            <option value="Event-driven">Event-driven</option>
            <option value="On-demand">On-demand</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Target Business Entity</span>
          <select
            value={draft.targetEntity}
            onChange={(e) =>
              setDraft({ ...draft, targetEntity: e.target.value as SyncTargetEntity })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {[
              'Shipments',
              'Vehicles',
              'Drivers',
              'Customers',
              'Warehouses',
              'Location records',
              'Incident records',
              'Knowledge documents',
            ].map((ent) => (
              <option key={ent} value={ent}>
                {ent}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Conflict Resolution Rule</span>
          <select
            value={draft.conflictResolution}
            onChange={(e) =>
              setDraft({
                ...draft,
                conflictResolution: e.target
                  .value as SynchronizationConfiguration['conflictResolution'],
              })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="Manual review before overwrite">Manual review before overwrite</option>
            <option value="Keep verified workspace record">Keep verified workspace record</option>
            <option value="Source timestamp preview">Source timestamp preview</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Duplicate Handling</span>
          <select
            value={draft.duplicateHandling}
            onChange={(e) =>
              setDraft({
                ...draft,
                duplicateHandling: e.target
                  .value as SynchronizationConfiguration['duplicateHandling'],
              })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="Skip duplicates">Skip duplicates</option>
            <option value="Flag for dispatcher review">Flag for dispatcher review</option>
          </select>
        </label>
      </div>

      <div className="flex items-center justify-between">
        {savedNotice ? (
          <span role="status" className="font-semibold text-success">
            Saved synchronization preferences.
          </span>
        ) : (
          <span className="text-[11px] text-navy-muted">
            Last sync: {config.lastSimulatedSync} · Next: {config.nextSyncPreview}
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            onSaveConfig(draft);
            setSavedNotice(true);
          }}
          className="btn-primary inline-flex items-center gap-1.5 text-xs"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Sync Config
        </button>
      </div>

      {syncJobs.length > 0 ? (
        <div className="space-y-2 border-t border-navy/10 pt-3">
          <strong className="text-[11px] uppercase tracking-wider text-navy-muted">
            Staged Sync Preview Jobs ({syncJobs.length})
          </strong>
          {syncJobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/65 p-2.5"
            >
              <div>
                <strong className="font-mono text-navy">{job.id}</strong> · {job.targetEntity} (
                {job.previewChangesCount} changes, {job.conflictsDetectedCount} conflicts)
                <p className="text-[11px] text-navy-muted">{job.summary}</p>
              </div>
              <StatusBadge tone="powder">{job.status}</StatusBadge>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
