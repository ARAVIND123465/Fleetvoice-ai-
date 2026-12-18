import { AlertTriangle, CheckCircle2, FileSearch, HelpCircle, Sparkles } from 'lucide-react';
import type { IncidentIntelligenceSummary } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface IncidentIntelligencePanelProps {
  intelligence: IncidentIntelligenceSummary;
}

export function IncidentIntelligencePanel({
  intelligence,
}: IncidentIntelligencePanelProps): JSX.Element {
  return (
    <section
      aria-label="Simulated AI incident intelligence panel"
      className="dark-surface rounded-card border border-navy bg-navy p-5 text-xs text-frost shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-frost/10 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-coral" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-frost">
              AI Incident Intelligence Summary
            </h2>
            <StatusBadge tone="powder">Simulated Analysis · Non-Binding</StatusBadge>
          </div>
          <p className="mt-1 text-powder">{intelligence.incidentSummary}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-frost/10 bg-surface/5 p-3.5">
          <strong className="inline-flex items-center gap-1.5 text-powder">
            <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
            Reported Facts (Caller / Operator)
          </strong>
          <ul className="list-disc space-y-1 pl-4 text-frost/85">
            {intelligence.reportedFacts.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 rounded-2xl border border-frost/10 bg-surface/5 p-3.5">
          <strong className="inline-flex items-center gap-1.5 text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Verified Mock Records
          </strong>
          <ul className="list-disc space-y-1 pl-4 text-frost/85">
            {intelligence.verifiedRecords.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 rounded-2xl border border-frost/10 bg-surface/5 p-3.5">
          <strong className="inline-flex items-center gap-1.5 text-coral">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Assumptions &amp; Missing Info (Unconfirmed)
          </strong>
          <ul className="list-disc space-y-1 pl-4 text-frost/80">
            {intelligence.assumptions.map((a) => (
              <li key={a}>Assumption: {a}</li>
            ))}
            {intelligence.missingInformation.map((m) => (
              <li key={m}>Missing info: {m}</li>
            ))}
            {intelligence.potentialContributingFactors.map((f) => (
              <li key={f}>Possible factor: {f}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 rounded-2xl border border-frost/10 bg-surface/5 p-3.5">
          <strong className="inline-flex items-center gap-1.5 text-powder">
            <AlertTriangle className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
            Delivery &amp; Customer Impact + Recommendations
          </strong>
          <p className="text-frost/85">
            <strong>Delivery:</strong> {intelligence.deliveryImpact}
          </p>
          <p className="text-frost/85">
            <strong>Customer:</strong> {intelligence.customerImpact}
          </p>
          <ul className="list-disc space-y-1 pl-4 text-powder">
            {intelligence.simulatedRecommendations.map((rec) => (
              <li key={rec}>Simulated recommendation: {rec}</li>
            ))}
          </ul>
          {intelligence.recommendedEscalation ? (
            <p className="rounded-lg bg-coral/15 px-2.5 py-1.5 font-semibold text-coral">
              Escalation Note: {intelligence.recommendedEscalation}
            </p>
          ) : null}
        </div>
      </div>

      <p className="mt-3 text-[11px] text-frost/60">
        Operational summary only — potential contributing factors are never asserted as confirmed
        root causes, and no approval action executes without human confirmation.
      </p>
    </section>
  );
}
