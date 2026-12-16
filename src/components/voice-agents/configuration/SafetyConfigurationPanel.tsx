import { Lock, ShieldCheck } from 'lucide-react';
import type { SafetyConfiguration } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface SafetyConfigurationPanelProps {
  safety: SafetyConfiguration;
  onChange: (patch: Partial<SafetyConfiguration>) => void;
}

export function SafetyConfigurationPanel({
  safety,
  onChange,
}: SafetyConfigurationPanelProps): JSX.Element {
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-navy/15 bg-powder-soft/55 p-4 text-xs">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-navy" aria-hidden="true" />
        <div>
          <strong className="block text-navy">Mandatory Operational Safety Guardrails</strong>
          <p className="mt-0.5 leading-relaxed text-navy-muted">
            High-impact actions require explicit human operator confirmation and cannot be disabled
            in agent templates or configuration forms. Note: Frontend validation is a UX safeguard
            only; production authorization must be enforced on the backend.
          </p>
        </div>
      </div>

      {/* Mandatory non-bypassable approval rules */}
      <div className="rounded-2xl border border-navy/15 bg-surface p-4">
        <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
          <h3 className="text-sm font-bold text-navy">Mandatory Human Approval Actions (Locked)</h3>
          <StatusBadge tone="coral">Non-Bypassable</StatusBadge>
        </div>
        <ul className="mt-3 space-y-2">
          {safety.approvalRules.map((rule) => (
            <li
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
                <strong className="text-navy">{rule.label}</strong>
              </div>
              <span className="text-[11px] font-semibold text-navy-muted">
                {rule.thresholdNote}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="safety-max-tools"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Max Permitted Tool Actions per Call
          </label>
          <input
            id="safety-max-tools"
            type="number"
            min={1}
            max={12}
            value={safety.maxToolActionsPerCall}
            onChange={(e) =>
              onChange({
                maxToolActionsPerCall: Math.max(1, Number.parseInt(e.target.value, 10) || 5),
              })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="safety-data-scope"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Data Access Restriction
          </label>
          <select
            id="safety-data-scope"
            value={safety.dataAccessScope}
            onChange={(e) =>
              onChange({
                dataAccessScope: e.target.value as SafetyConfiguration['dataAccessScope'],
              })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="Assigned Workspace Shipments & Vehicles Only">
              Assigned Workspace Shipments &amp; Vehicles Only
            </option>
            <option value="Read-Only Dispatch Registry">Read-Only Dispatch Registry</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="safety-driver-notice"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Driver Safety Instructions
          </label>
          <input
            id="safety-driver-notice"
            type="text"
            value={safety.driverSafetyNotice}
            onChange={(e) => onChange({ driverSafetyNotice: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="safety-emergency"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Emergency Escalation Guidance
          </label>
          <input
            id="safety-emergency"
            type="text"
            value={safety.emergencyGuidance}
            onChange={(e) => onChange({ emergencyGuidance: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="safety-verify-fail"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Failed Verification Handling
          </label>
          <input
            id="safety-verify-fail"
            type="text"
            value={safety.failedVerificationHandling}
            onChange={(e) => onChange({ failedVerificationHandling: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="safety-tool-fail"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Tool Execution Failure Handling
          </label>
          <input
            id="safety-tool-fail"
            type="text"
            value={safety.toolFailureHandling}
            onChange={(e) => onChange({ toolFailureHandling: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>
      </div>

      <div>
        <span className="block text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
          Human Escalation Triggers
        </span>
        <div className="mt-2 space-y-2">
          {safety.escalationRules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 px-3 py-2 text-xs"
            >
              <span className="text-navy">{rule.trigger}</span>
              <span className="font-bold text-navy-muted">
                → {rule.targetRole} ({rule.priority})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
