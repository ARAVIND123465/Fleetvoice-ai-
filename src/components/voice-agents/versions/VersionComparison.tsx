import { useState } from 'react';
import { GitCompare } from 'lucide-react';
import { mockVoiceAgentService } from '@/services/mockVoiceAgent.service';
import type { AgentVersion } from '@/types/voiceAgent.types';

interface VersionComparisonProps {
  versions: ReadonlyArray<AgentVersion>;
}

export function VersionComparison({ versions }: VersionComparisonProps): JSX.Element {
  const [leftVersionNum, setLeftVersionNum] = useState<string>(versions[1]?.versionNumber ?? '');
  const [rightVersionNum, setRightVersionNum] = useState<string>(versions[0]?.versionNumber ?? '');

  if (versions.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-navy/20 bg-frost/60 p-5 text-center text-xs text-navy-muted">
        Publish at least two snapshots to inspect side-by-side configuration diffs.
      </div>
    );
  }

  const left = versions.find((v) => v.versionNumber === leftVersionNum) ?? versions[1];
  const right = versions.find((v) => v.versionNumber === rightVersionNum) ?? versions[0];
  const diffs = mockVoiceAgentService.compareVersions(left, right);

  return (
    <div className="space-y-3 rounded-2xl border border-navy/15 bg-frost/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-navy" aria-hidden="true" />
          <strong className="text-sm font-bold text-navy">Configuration Comparison</strong>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Compare base version"
            value={left.versionNumber}
            onChange={(e) => setLeftVersionNum(e.target.value)}
            className="min-h-[32px] rounded-lg border border-navy/15 bg-surface px-2.5 font-mono font-semibold text-navy"
          >
            {versions.map((v) => (
              <option key={`l-${v.versionNumber}`} value={v.versionNumber}>
                {v.versionNumber}
              </option>
            ))}
          </select>
          <span className="text-navy-muted">vs</span>
          <select
            aria-label="Compare target version"
            value={right.versionNumber}
            onChange={(e) => setRightVersionNum(e.target.value)}
            className="min-h-[32px] rounded-lg border border-navy/15 bg-surface px-2.5 font-mono font-semibold text-navy"
          >
            {versions.map((v) => (
              <option key={`r-${v.versionNumber}`} value={v.versionNumber}>
                {v.versionNumber}
              </option>
            ))}
          </select>
        </div>
      </div>

      {diffs.length === 0 ? (
        <p className="rounded-xl bg-surface p-3 text-xs text-navy-muted">
          No differences detected between {left.versionNumber} and {right.versionNumber}.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-navy/10 bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-frost text-[10px] font-bold uppercase text-navy-muted">
              <tr>
                <th className="px-3 py-2">Configuration Field</th>
                <th className="px-3 py-2">{left.versionNumber}</th>
                <th className="px-3 py-2">{right.versionNumber}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {diffs.map((d) => (
                <tr key={d.field}>
                  <td className="px-3 py-2 font-semibold text-navy">{d.field}</td>
                  <td className="px-3 py-2 text-navy-muted">{d.previousValue}</td>
                  <td className="px-3 py-2 font-semibold text-navy">{d.nextValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
