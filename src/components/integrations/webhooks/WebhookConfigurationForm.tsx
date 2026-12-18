import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Webhook } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { AUTH_METHODS } from '@/schemas/integration.schema';
import {
  WEBHOOK_EVENT_CATEGORIES,
  webhookConfigSchema,
  type WebhookConfigValues,
} from '@/schemas/webhook.schema';

interface WebhookConfigurationFormProps {
  onCreateWebhook: (values: WebhookConfigValues) => void;
}

export function WebhookConfigurationForm({
  onCreateWebhook,
}: WebhookConfigurationFormProps): JSX.Element {
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<WebhookConfigValues>({
    resolver: zodResolver(webhookConfigSchema),
    defaultValues: {
      name: '',
      direction: 'Outgoing Preview',
      eventType: 'Shipment delayed',
      destinationPlaceholder: 'https://sandbox-partner.fleetvoice-demo.example/webhooks',
      authPreference: 'Bearer Token',
      signatureVerificationMode: 'HMAC-SHA256 Preview (Backend Managed)',
      retryMaxAttempts: 3,
    },
  });

  const submitForm = (vals: WebhookConfigValues) => {
    onCreateWebhook(vals);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(submitForm)} className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
        <Webhook className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <div>
          <strong className="font-display text-base font-semibold text-navy">
            Create Simulated Webhook Configuration
          </strong>
          <p className="text-[11px] text-navy-muted">
            Preview endpoints only — no live public webhook listeners or signing secrets stored.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Webhook Name</span>
          <input
            type="text"
            placeholder="e.g., Salem Breakdown Event Hook"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Direction</span>
          <select
            {...register('direction')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="Incoming Preview">Incoming Preview</option>
            <option value="Outgoing Preview">Outgoing Preview</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Event Category</span>
          <select
            {...register('eventType')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {WEBHOOK_EVENT_CATEGORIES.map((ev) => (
              <option key={ev} value={ev}>
                {ev}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy sm:col-span-2">
          <span>Endpoint Placeholder URL</span>
          <input
            type="text"
            {...register('destinationPlaceholder')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Auth Preference</span>
          <select
            {...register('authPreference')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {AUTH_METHODS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Webhook Configuration
        </button>
      </div>
    </form>
  );
}
