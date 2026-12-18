import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FLEETVOICE_DESTINATION_FIELDS } from '@/data/connections.mock';
import { dataMappingRowSchema, type DataMappingRowValues } from '@/schemas/integration.schema';
import { applySafeStructuredMappings } from '@/services/dataMapping.service';
import type { DataMapping } from '@/types/integration.types';

interface DataMappingEditorProps {
  mappings: ReadonlyArray<DataMapping>;
  onAddMapping: (row: DataMappingRowValues) => void;
  onRemoveMapping: (mappingId: string) => void;
}

const DEFAULT_SAMPLE_PAYLOAD = JSON.stringify(
  {
    external_order_id: 'ORD-8821',
    truck_number: 'KA-01-FB-2041',
    driver_name: 'Karthik M.',
    delivery_status: 'DELAYED',
    tracking_timestamp: '2026-12-18T14:25:00+05:30',
    expected_delivery: '2026-12-18T17:30:00+05:30',
  },
  null,
  2,
);

export function DataMappingEditor({
  mappings,
  onAddMapping,
  onRemoveMapping,
}: DataMappingEditorProps): JSX.Element {
  const [sampleJson, setSampleJson] = useState(DEFAULT_SAMPLE_PAYLOAD);

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<DataMappingRowValues>({
    resolver: zodResolver(dataMappingRowSchema),
    defaultValues: {
      sourceField: '',
      destinationField: FLEETVOICE_DESTINATION_FIELDS[0].path,
      valueType: 'string',
      required: false,
      defaultValue: '',
      dateFormatPreference: 'ISO-8601',
    },
  });

  const preview = useMemo(
    () => applySafeStructuredMappings(sampleJson, mappings),
    [sampleJson, mappings],
  );

  const submitRow = (vals: DataMappingRowValues) => {
    onAddMapping(vals);
    reset();
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="fv-card space-y-4 p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Structured Field Mappings ({mappings.length})
          </strong>
          <p className="text-[11px] text-navy-muted">
            Safe declarative mappings only — no arbitrary code execution or eval.
          </p>

          <ul className="space-y-2">
            {mappings.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/70 p-2.5"
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-navy">
                  <span>{m.sourceField}</span>
                  <ArrowRight className="h-3 w-3 text-coral-deep" aria-hidden="true" />
                  <span>{m.destinationField}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-navy-muted">
                    {m.valueType} {m.required ? '· req' : ''}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove mapping ${m.sourceField}`}
                    onClick={() => onRemoveMapping(m.id)}
                    className="rounded p-1 text-coral-deep hover:bg-coral-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleSubmit(submitRow)}
            className="space-y-3 border-t border-navy/10 pt-3"
          >
            <strong className="block text-navy">Add Field Mapping</strong>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1 font-semibold text-navy">
                <span>External Source Key</span>
                <input
                  type="text"
                  placeholder="e.g. external_order_id"
                  {...register('sourceField')}
                  className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 font-mono text-navy"
                />
                {errors.sourceField ? (
                  <span className="block text-[10px] text-coral-deep">
                    {errors.sourceField.message}
                  </span>
                ) : null}
              </label>

              <label className="space-y-1 font-semibold text-navy">
                <span>FleetVoice Field</span>
                <select
                  {...register('destinationField')}
                  className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 text-navy"
                >
                  {FLEETVOICE_DESTINATION_FIELDS.map((f) => (
                    <option key={f.path} value={f.path}>
                      {f.label} ({f.path})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 font-semibold text-navy">
                <span>Data Type</span>
                <select
                  {...register('valueType')}
                  className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 text-navy"
                >
                  <option value="string">string</option>
                  <option value="number">number</option>
                  <option value="boolean">boolean</option>
                  <option value="iso-date">iso-date</option>
                </select>
              </label>

              <label className="space-y-1 font-semibold text-navy">
                <span>Default Fallback Value</span>
                <input
                  type="text"
                  {...register('defaultValue')}
                  className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 text-navy"
                />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 font-semibold text-navy">
                <input type="checkbox" {...register('required')} className="accent-coral" />
                Required Field
              </label>
              <button type="submit" className="btn-primary inline-flex items-center gap-1 text-xs">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Mapping
              </button>
            </div>
          </form>
        </div>

        <div className="fv-card space-y-3 p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Safe Transformation Preview
          </strong>
          <label className="block space-y-1 font-semibold text-navy">
            <span>Sample External Payload JSON</span>
            <textarea
              rows={6}
              value={sampleJson}
              onChange={(e) => setSampleJson(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 p-2.5 font-mono text-[11px] text-navy"
            />
          </label>

          {preview.error ? <p className="font-semibold text-coral-deep">{preview.error}</p> : null}
          {preview.missingRequiredFields.length > 0 ? (
            <p className="font-semibold text-coral-deep">
              Missing required external keys: {preview.missingRequiredFields.join(', ')}
            </p>
          ) : null}

          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase text-navy-muted">
              Mapped FleetVoice Domain Preview
            </span>
            <pre className="max-h-52 overflow-auto rounded-xl border border-navy/10 bg-navy p-3 font-mono text-[11px] text-frost">
              {JSON.stringify(preview.transformedRecord, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
