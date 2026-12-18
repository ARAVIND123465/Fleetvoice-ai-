import { ShieldCheck } from 'lucide-react';
import { formatMinorCurrency } from '@/services/billingCalculation.service';
import type { BudgetConfiguration } from '@/types/billing.types';

export function BudgetConfigurationPanel({
  budget,
  onUpdateBudget,
  canEdit,
}: {
  budget: BudgetConfiguration;
  onUpdateBudget: (patch: Partial<BudgetConfiguration>) => void;
  canEdit: boolean;
}): JSX.Element {
  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
        <div>
          <strong className="font-display text-base font-semibold text-navy">
            Soft Budget Cap &amp; Alert Safeguard
          </strong>
          <p className="text-[11px] text-navy-muted">
            Budget warnings trigger in-app notifications ONLY — never block safety workflows or
            emergency driver triage.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 font-semibold text-success">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Critical Ops Protected
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Monthly Soft Budget ({budget.currency})</span>
          <input
            type="number"
            disabled={!canEdit}
            min={1000}
            value={Math.round(budget.monthlyBudgetMinorUnits / 100)}
            onChange={(e) =>
              onUpdateBudget({
                monthlyBudgetMinorUnits: Math.max(0, Number(e.target.value)) * 100,
              })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
          <span className="block text-[10px] text-navy-muted">
            Formatted: {formatMinorCurrency(budget.monthlyBudgetMinorUnits, budget.currency)}
          </span>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Warning Threshold (%)</span>
          <input
            type="number"
            disabled={!canEdit}
            min={10}
            max={100}
            value={budget.warningThresholdPct}
            onChange={(e) =>
              onUpdateBudget({
                warningThresholdPct: Math.min(100, Math.max(10, Number(e.target.value))),
              })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="flex items-center gap-2 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy">
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={budget.softCapAlertEnabled}
            onChange={(e) => onUpdateBudget({ softCapAlertEnabled: e.target.checked })}
            className="accent-coral"
          />
          Trigger In-App Alert at Threshold
        </label>
      </div>
    </section>
  );
}
