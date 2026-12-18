import { useState } from 'react';
import { Check, Copy, Play, RefreshCw } from 'lucide-react';
import { redactSensitiveFieldsJson } from '@/services/mockIntegration.service';
import type { WebhookEvent } from '@/types/webhook.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WebhookEventInspectorProps {
  events: ReadonlyArray<WebhookEvent>;
  onReplayEvent: (eventId: string) => void;
  onSimulateEventWithId: (eventId: string) => { duplicateBlocked: boolean };
}

export function WebhookEventInspector({
  events,
  onReplayEvent,
  onSimulateEventWithId,
}: WebhookEventInspectorProps): JSX.Element {
  const [selectedId, setSelectedId] = useState<string>(events[0]?.id ?? '');
  const [copied, setCopied] = useState(false);
  const [customEventId, setCustomEventId] = useState('EVT-WHK-701');
  const [dupNotice, setDupNotice] = useState<string | null>(null);

  const active = events.find((e) => e.id === selectedId) ?? events[0];

  const handleCopy = () => {
    if (!active) return;
    const sanitized = redactSensitiveFieldsJson(active.payloadJson);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(sanitized);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-xs text-frost">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-3">
        <strong className="font-display text-base font-semibold text-frost">
          Webhook Event Debugger &amp; Idempotency Guard
        </strong>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Test webhook event ID for duplicate prevention"
            value={customEventId}
            onChange={(e) => setCustomEventId(e.target.value)}
            className="w-36 rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-1.5 font-mono text-frost"
          />
          <button
            type="button"
            onClick={() => {
              const res = onSimulateEventWithId(customEventId.trim() || `EVT-${Date.now()}`);
              setDupNotice(
                res.duplicateBlocked
                  ? `Duplicate event ID "${customEventId}" blocked cleanly via idempotency check.`
                  : `Simulated delivery recorded for "${customEventId}".`,
              );
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-coral px-3 py-1.5 font-bold text-navy"
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            Trigger Event ID
          </button>
        </div>
      </div>

      {dupNotice ? (
        <p
          role="status"
          className="mb-3 rounded-xl border border-powder/30 bg-surface/10 px-3 py-2 text-powder"
        >
          {dupNotice}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ul className="max-h-64 space-y-2 overflow-y-auto pr-1 lg:col-span-5">
          {events.map((ev) => (
            <li key={`${ev.id}-${ev.timestamp}-${ev.processingStatus}`}>
              <button
                type="button"
                onClick={() => setSelectedId(ev.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left ${
                  active?.id === ev.id
                    ? 'border-coral bg-surface/15'
                    : 'border-frost/10 bg-surface/5 hover:bg-surface/10'
                }`}
              >
                <div>
                  <strong className="block font-mono text-frost">{ev.id}</strong>
                  <span className="text-[11px] text-powder">
                    {ev.eventType} · Attempts: {ev.deliveryAttempts}
                  </span>
                </div>
                <StatusBadge
                  tone={
                    ev.processingStatus === 'Processed (Sim)'
                      ? 'success'
                      : ev.processingStatus === 'Failed' ||
                          ev.processingStatus === 'Duplicate Ignored'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {ev.processingStatus}
                </StatusBadge>
              </button>
            </li>
          ))}
        </ul>

        <div className="space-y-3 rounded-2xl border border-frost/15 bg-navy-mid/60 p-4 lg:col-span-7">
          {active ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="font-mono text-sm text-frost">{active.id}</strong>
                  <span className="ml-2 text-powder">
                    Signature: {active.signatureVerified ? 'Verified (Simulated)' : 'Unchecked'}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg border border-frost/20 px-2.5 py-1 font-semibold text-frost hover:bg-surface/10"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-success" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        Copy Sanitized
                      </>
                    )}
                  </button>
                  {active.processingStatus === 'Failed' ? (
                    <button
                      type="button"
                      onClick={() => onReplayEvent(active.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-coral px-2.5 py-1 font-bold text-navy"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Replay Event
                    </button>
                  ) : null}
                </div>
              </div>

              {active.errorDetail ? (
                <p className="text-[11px] font-semibold text-coral">{active.errorDetail}</p>
              ) : null}

              <div>
                <span className="text-[10px] font-bold uppercase text-powder">
                  Headers (Simulated)
                </span>
                <pre className="mt-1 overflow-auto rounded-lg bg-navy p-2 font-mono text-[11px] text-frost">
                  {active.headersJson}
                </pre>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-powder">
                  Sanitized Payload
                </span>
                <pre className="mt-1 overflow-auto rounded-lg bg-navy p-2 font-mono text-[11px] text-frost">
                  {redactSensitiveFieldsJson(active.payloadJson)}
                </pre>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
