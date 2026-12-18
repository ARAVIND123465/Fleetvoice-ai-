import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { WORKFLOW_VARIABLES } from '@/data/workflowNodes.mock';
import {
  buildExecutionContextMap,
  resolveSafeVariables,
} from '@/services/variableResolver.service';
import type { InputMapping, WorkflowVariableType } from '@/types/workflowNode.types';

interface VariableMappingEditorProps {
  mappings: ReadonlyArray<InputMapping>;
  samplePayloadJson: string;
  onChange: (nextMappings: InputMapping[]) => void;
}

export function VariableMappingEditor({
  mappings,
  samplePayloadJson,
  onChange,
}: VariableMappingEditorProps): JSX.Element {
  const [targetField, setTargetField] = useState('');
  const [selectedToken, setSelectedToken] = useState<string>(WORKFLOW_VARIABLES[0].path);
  const [valueType, setValueType] = useState<WorkflowVariableType>('String');
  const [defaultValue, setDefaultValue] = useState('');

  const ctx = useMemo(() => buildExecutionContextMap(samplePayloadJson), [samplePayloadJson]);

  const addMapping = () => {
    const cleanField = targetField.trim();
    if (!cleanField) return;
    const next: InputMapping = {
      id: `map-${Date.now().toString().slice(-4)}`,
      targetField: cleanField,
      sourceExpression: `{{${selectedToken}}}`,
      valueType,
      defaultValue,
    };
    onChange([...mappings, next]);
    setTargetField('');
    setDefaultValue('');
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
        <strong className="block text-navy">Safe Variable Resolver (Allowlisted Mock Keys)</strong>
        <p className="mt-0.5 text-[11px] text-navy-muted">
          Map upstream node outputs without arbitrary JavaScript expressions or `eval`.
        </p>

        <div className="mt-2.5 grid grid-cols-1 gap-2">
          <input
            type="text"
            value={targetField}
            onChange={(e) => setTargetField(e.target.value)}
            placeholder="Target parameter (e.g., shipmentId)"
            aria-label="Target parameter name"
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1.5 text-navy"
          />

          <div className="flex gap-1.5">
            <select
              value={selectedToken}
              onChange={(e) => {
                const path = e.target.value;
                setSelectedToken(path);
                const found = WORKFLOW_VARIABLES.find((v) => v.path === path);
                if (found) setValueType(found.valueType);
              }}
              aria-label="Select source variable token"
              className="flex-1 rounded-lg border border-navy/15 bg-surface px-2 py-1.5 font-mono text-[11px] text-navy"
            >
              {WORKFLOW_VARIABLES.map((v) => (
                <option key={v.path} value={v.path}>
                  {v.path} ({v.valueType})
                </option>
              ))}
            </select>

            <input
              type="text"
              value={defaultValue}
              onChange={(e) => setDefaultValue(e.target.value)}
              placeholder="Default fallback"
              aria-label="Default variable value"
              className="w-28 rounded-lg border border-navy/15 bg-surface px-2 py-1.5 text-navy"
            />
          </div>

          <button
            type="button"
            onClick={addMapping}
            className="inline-flex min-h-[30px] items-center justify-center gap-1 rounded-lg bg-navy px-3 font-semibold text-frost hover:bg-navy-mid"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Variable Mapping
          </button>
        </div>
      </div>

      {mappings.length === 0 ? (
        <p className="text-[11px] text-navy-muted">No custom input mappings defined yet.</p>
      ) : (
        <ul className="space-y-2">
          {mappings.map((m) => (
            <li
              key={m.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-navy/10 bg-surface p-2.5"
            >
              <div>
                <div className="font-mono font-bold text-navy">
                  {m.targetField} ← {m.sourceExpression}
                </div>
                <div className="text-[11px] text-navy-muted">
                  Type: {m.valueType} · Preview:{' '}
                  <strong className="text-navy">
                    {resolveSafeVariables(m.sourceExpression, ctx, m.defaultValue)}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChange(mappings.filter((item) => item.id !== m.id))}
                aria-label={`Remove mapping ${m.targetField}`}
                className="rounded p-1 text-coral-ink hover:bg-coral-soft/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
