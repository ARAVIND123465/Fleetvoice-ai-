import { Plus, Trash2 } from 'lucide-react';
import { CONDITION_OPERATORS, WORKFLOW_VARIABLES } from '@/data/workflowNodes.mock';
import type { WorkflowCondition, WorkflowConditionOperator } from '@/types/workflowNode.types';

interface ConditionBuilderProps {
  conditions: ReadonlyArray<WorkflowCondition>;
  onChange: (next: WorkflowCondition[]) => void;
}

export function ConditionBuilder({ conditions, onChange }: ConditionBuilderProps): JSX.Element {
  const addRule = () => {
    const next: WorkflowCondition = {
      id: `cond-${Date.now().toString().slice(-4)}`,
      fieldPath: 'incident.severity',
      operator: 'Equals',
      expectedValue: 'Critical',
      branchLabel: 'True',
    };
    onChange([...conditions, next]);
  };

  const updateRule = (id: string, patch: Partial<WorkflowCondition>) => {
    onChange(conditions.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <strong className="text-navy">Structured Condition Rules</strong>
        <button
          type="button"
          onClick={addRule}
          className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          Add Rule
        </button>
      </div>

      {conditions.map((c) => (
        <div key={c.id} className="space-y-2 rounded-xl border border-navy/10 bg-frost/60 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Condition field path"
              value={c.fieldPath}
              onChange={(e) => updateRule(c.id, { fieldPath: e.target.value })}
              className="flex-1 rounded-lg border border-navy/15 bg-surface px-2 py-1 font-mono text-[11px] text-navy"
            >
              {WORKFLOW_VARIABLES.map((v) => (
                <option key={v.path} value={v.path}>
                  {v.path}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onChange(conditions.filter((item) => item.id !== c.id))}
              aria-label="Delete condition rule"
              className="text-coral-ink"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Condition operator"
              value={c.operator}
              onChange={(e) =>
                updateRule(c.id, { operator: e.target.value as WorkflowConditionOperator })
              }
              className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] font-semibold text-navy"
            >
              {CONDITION_OPERATORS.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>

            <input
              type="text"
              aria-label="Condition expected value"
              value={c.expectedValue}
              onChange={(e) => updateRule(c.id, { expectedValue: e.target.value })}
              placeholder="Value..."
              className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-[11px] text-navy"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
