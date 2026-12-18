import { zodResolver } from '@hookform/resolvers/zod';
import { BellPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { billingAlertSchema, type BillingAlertValues } from '@/schemas/billingAlert.schema';

export function UsageAlertForm({
  onCreateAlert,
}: {
  onCreateAlert: (vals: BillingAlertValues) => void;
}): JSX.Element {
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<BillingAlertValues>({
    resolver: zodResolver(billingAlertSchema),
    defaultValues: {
      name: '',
      triggerKind: '90% allowance',
      resourceType: 'voice_call_minutes',
      thresholdPctOrAmount: 90,
      recipientRole: 'Billing Administrator',
      channelPreference: 'In-app Notification Center (Simulated)',
    },
  });

  const submitForm = (vals: BillingAlertValues) => {
    onCreateAlert(vals);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(submitForm)} className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-2.5">
        <BellPlus className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <strong className="font-display text-base font-semibold text-navy">
          Configure Simulated Usage &amp; Budget Alert Rule
        </strong>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Alert Rule Name</span>
          <input
            type="text"
            placeholder="e.g., Voice 90% Critical Notice"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Trigger Type</span>
          <select
            {...register('triggerKind')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {[
              '50% allowance',
              '75% allowance',
              '90% allowance',
              '100% allowance',
              'Custom threshold',
              'Monthly budget',
              'Unexpected spike',
              'Estimated overage',
              'Upcoming renewal',
              'Invoice due',
            ].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Resource Meter</span>
          <select
            {...register('resourceType')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="voice_call_minutes">Voice AI Minutes</option>
            <option value="workflow_executions">Workflow Executions</option>
            <option value="llm_input_tokens">LLM Input Tokens</option>
            <option value="llm_output_tokens">LLM Output Tokens</option>
            <option value="api_requests">API Requests</option>
            <option value="mcp_tool_executions">MCP Tool Executions</option>
            <option value="document_storage_mb">Knowledge Storage (MB)</option>
            <option value="budget">Monthly Budget</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Threshold Value (% or Units)</span>
          <input
            type="number"
            {...register('thresholdPctOrAmount')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Recipient Role</span>
          <input
            type="text"
            {...register('recipientRole')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Notification Channel (Local Only)</span>
          <select
            {...register('channelPreference')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="In-app Notification Center (Simulated)">
              In-app Notification Center (Simulated)
            </option>
            <option value="Digest Preview Only">Digest Preview Only</option>
          </select>
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary text-xs">
          Save Alert Rule
        </button>
      </div>
    </form>
  );
}
