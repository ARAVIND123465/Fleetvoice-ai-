import { ShieldCheck } from 'lucide-react';

interface DemoPrivacyNoticeProps {
  disclaimer?: string | null;
}

export function DemoPrivacyNotice({ disclaimer }: DemoPrivacyNoticeProps): JSX.Element {
  return (
    <div className="rounded-2xl border border-frost/15 bg-surface/5 p-3 text-xs text-powder">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-frost">Temporary Voice Session &amp; Road Safety</p>
          <p className="leading-relaxed">
            {disclaimer ||
              'Microphone audio is processed in memory solely during this active demonstration and is never stored or used to execute real dispatches. Use voice mode only when safely parked.'}
          </p>
        </div>
      </div>
    </div>
  );
}
