import { useState, type FormEvent } from 'react';
import { Layers, PlusCircle } from 'lucide-react';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlanVersionConfig } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function PlanVersioningPanel(): JSX.Element {
  const planVersions = useSuperAdminStore((s) => s.planVersions);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const createPlanVersion = useSuperAdminStore((s) => s.createPlanVersion);

  const [tierName, setTierName] = useState<PlanVersionConfig['tierName']>('Professional (Custom)');
  const [versionTag, setVersionTag] = useState('v2.5-draft');
  const [voiceMinutesAllowance, setVoiceMinutesAllowance] = useState(15000);
  const [vehicleLimit, setVehicleLimit] = useState(150);

  const canManage = hasPlatformPermission(role, 'platform.plans.manage');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || !versionTag.trim()) return;
    createPlanVersion({
      tierName,
      versionTag: versionTag.trim(),
      isPublished: false,
      pricingDisplayLabel: 'Custom (Configurable Draft)',
      voiceMinutesAllowance,
      workflowRunsAllowance: voiceMinutesAllowance * 2,
      vehicleLimit,
      seatLimit: Math.max(10, Math.round(vehicleLimit / 2)),
      enabledModules: ['Fleet', 'Voice AI', 'Incident Playbooks', 'Workflow Studio'],
    });
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Plan Versioning &amp; Custom Pricing Guardrail:</strong> Published plan versions
        remain immutable so active tenant subscriptions never silently shift allowances. Commercial
        tiers follow FleetVoice AI Custom Pricing rather than invented public list prices.
      </div>

      {canManage ? (
        <form onSubmit={handleCreate} className="fv-card grid grid-cols-1 gap-3 p-5 sm:grid-cols-4">
          <label className="space-y-1 font-semibold text-navy">
            <span>Tier Family</span>
            <select
              value={tierName}
              onChange={(e) => setTierName(e.target.value as PlanVersionConfig['tierName'])}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
            >
              <option value="Starter (Custom)">Starter (Custom)</option>
              <option value="Professional (Custom)">Professional (Custom)</option>
              <option value="Enterprise (Custom)">Enterprise (Custom)</option>
            </select>
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Version Tag</span>
            <input
              type="text"
              aria-label="New plan version tag"
              value={versionTag}
              onChange={(e) => setVersionTag(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
            />
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Voice Minutes Quota</span>
            <input
              type="number"
              min={500}
              value={voiceMinutesAllowance}
              onChange={(e) => setVoiceMinutesAllowance(Number(e.target.value))}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex-1 space-y-1 font-semibold text-navy">
              <span>Vehicles Cap</span>
              <input
                type="number"
                min={5}
                value={vehicleLimit}
                onChange={(e) => setVehicleLimit(Number(e.target.value))}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2"
              />
            </label>
            <button type="submit" className="btn-primary inline-flex items-center gap-1 text-xs">
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Create Draft
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {planVersions.map((plan) => (
          <article key={plan.id} className="fv-card flex flex-col justify-between space-y-3 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-coral-deep">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {plan.versionTag}
                </span>
                <StatusBadge tone={plan.isPublished ? 'success' : 'powder'}>
                  {plan.isPublished ? 'Published (Immutable)' : 'Draft'}
                </StatusBadge>
              </div>
              <h3 className="mt-1 font-display text-lg font-semibold text-navy">{plan.tierName}</h3>
              <p className="text-[11px] font-semibold text-navy-muted">
                {plan.pricingDisplayLabel}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 text-[11px]">
              <div>
                <span className="text-navy-muted">Voice Allowance</span>
                <strong className="block text-navy">
                  {plan.voiceMinutesAllowance.toLocaleString()} mins
                </strong>
              </div>
              <div>
                <span className="text-navy-muted">Vehicle Limit</span>
                <strong className="block text-navy">{plan.vehicleLimit} trucks</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {plan.enabledModules.map((mod) => (
                <span
                  key={mod}
                  className="rounded-lg bg-powder-soft px-2 py-0.5 text-[10px] font-semibold text-navy"
                >
                  {mod}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
