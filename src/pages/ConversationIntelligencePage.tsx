import { useMemo, useState } from 'react';
import { Check, Pause, Play } from 'lucide-react';
import type { LanguageCode } from '@/data/liveCall';
import { SIMULATED_CALL_HISTORY } from '@/data/productPages';
import { useDocumentTitle, useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { FinalCTA } from '@/components/FinalCTA';
import { Waveform } from '@/components/LiveCall/Waveform';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type LanguageFilter = 'all' | LanguageCode;
type StatusFilter = 'All' | 'Resolved' | 'Pending Approval' | 'Escalated';

const LANG_FILTERS: ReadonlyArray<{ value: LanguageFilter; label: string }> = [
  { value: 'all', label: 'All languages' },
  { value: 'en', label: 'English' },
  { value: 'ta', label: 'Tamil' },
  { value: 'hi', label: 'Hindi' },
  { value: 'kn', label: 'Kannada' },
];

const STATUS_FILTERS: ReadonlyArray<StatusFilter> = [
  'All',
  'Resolved',
  'Pending Approval',
  'Escalated',
];

export default function ConversationIntelligencePage(): JSX.Element {
  useDocumentTitle('Conversation Intelligence');
  const reducedMotion = useReducedMotion();

  const [langFilter, setLangFilter] = useState<LanguageFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [selectedCallId, setSelectedCallId] = useState<string>(SIMULATED_CALL_HISTORY[0].id);
  const [playingAudio, setPlayingAudio] = useState<boolean>(false);

  const filteredCalls = useMemo(
    () =>
      SIMULATED_CALL_HISTORY.filter((call) => {
        const langMatch = langFilter === 'all' || call.language === langFilter;
        const statusMatch = statusFilter === 'All' || call.status === statusFilter;
        return langMatch && statusMatch;
      }),
    [langFilter, statusFilter],
  );

  const selectedCall =
    filteredCalls.find((c) => c.id === selectedCallId) ?? filteredCalls[0] ?? null;

  return (
    <>
      <PageHero
        eyebrow="Conversation Intelligence"
        badge="Illustrative sample data"
        titlePrefix="Turn every voice call into auditable"
        titleHighlight="records"
        description="Filter simulated multilingual conversations by language or status, inspect transcripts and review the actions executed across dispatch."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
      />

      {/* Agent Performance Preview */}
      <section className="relative z-10 pb-8">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="fv-card">
              <Badge className="mb-2">Illustrative</Badge>
              <div className="font-sans text-3xl font-extrabold text-navy">82%</div>
              <p className="mt-1 text-sm text-navy-muted">
                calls resolved without dispatcher escalation (sample)
              </p>
            </div>
            <div className="fv-card">
              <Badge className="mb-2">Illustrative</Badge>
              <div className="font-sans text-3xl font-extrabold text-navy">4</div>
              <p className="mt-1 text-sm text-navy-muted">
                supported call languages with mid-call switching
              </p>
            </div>
            <div className="fv-card">
              <Badge className="mb-2">Illustrative</Badge>
              <div className="font-sans text-3xl font-extrabold text-navy">00:59</div>
              <p className="mt-1 text-sm text-navy-muted">
                illustrative average call duration across check-ins
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call History + Transcript Inspector */}
      <section className="section-shell bg-grad-call animate-grad-shift text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Inspect simulated call <span className="gradient-text">history</span>
            </h2>
          </Reveal>

          <div className="my-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by language">
              {LANG_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={langFilter === f.value}
                  onClick={() => setLangFilter(f.value)}
                  className={cn(
                    'min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors',
                    langFilter === f.value
                      ? 'border-navy bg-navy text-surface'
                      : 'border-navy/20 bg-surface text-navy',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    'min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors',
                    statusFilter === status
                      ? 'border-navy bg-navy text-surface'
                      : 'border-navy/20 bg-surface text-navy',
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.95fr_1.35fr]">
            <div className="flex flex-col gap-2.5">
              {filteredCalls.length === 0 ? (
                <div className="fv-card text-sm text-navy-muted">
                  No simulated calls match the selected language and status filters.
                </div>
              ) : (
                filteredCalls.map((call) => {
                  const active = selectedCall?.id === call.id;
                  return (
                    <button
                      key={call.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedCallId(call.id);
                        setPlayingAudio(false);
                      }}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition-all',
                        active
                          ? 'border-navy bg-navy text-frost shadow-lg'
                          : 'border-navy/15 bg-surface text-navy hover:bg-frost',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="font-display text-base font-semibold">
                          {call.vehicleId} · {call.shipmentId}
                        </strong>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                            active ? 'bg-coral text-navy' : 'bg-powder-soft text-navy',
                          )}
                        >
                          {call.status}
                        </span>
                      </div>
                      <p
                        className={cn(
                          'mt-1 text-xs',
                          active ? 'text-powder-soft' : 'text-navy-muted',
                        )}
                      >
                        {call.languageLabel} · {call.direction} · {call.duration}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            {selectedCall ? (
              <div className="fv-card space-y-5" aria-live="polite">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-navy">
                      {selectedCall.vehicleId} · {selectedCall.shipmentId} (
                      {selectedCall.languageLabel})
                    </h3>
                    <p className="text-xs text-navy-muted">
                      {selectedCall.direction} · {selectedCall.duration} · Simulated transcript
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPlayingAudio((prev) => !prev)}
                  >
                    {playingAudio ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        Pause Waveform
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Preview Waveform
                      </>
                    )}
                  </Button>
                </div>

                <Waveform active={playingAudio} reducedMotion={reducedMotion} />

                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                    Call summary (Simulated)
                  </span>
                  <p className="mt-1 text-sm text-navy">{selectedCall.summary}</p>
                </div>

                <div className="space-y-2.5">
                  {selectedCall.transcript.map((line, i) => (
                    <div
                      key={`${selectedCall.id}-${i}`}
                      className={cn(
                        'max-w-[90%] rounded-2xl border px-3.5 py-2.5 text-sm',
                        line.speaker === 'FleetVoice AI'
                          ? 'border-navy/10 bg-frost text-navy'
                          : 'ml-auto border-coral-deep/20 bg-coral-soft text-navy',
                      )}
                    >
                      <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
                        {line.speaker}
                      </span>
                      {line.text}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-navy/10 pt-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                      Operational outcomes
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs font-semibold text-navy">
                      {selectedCall.outcomes.map((out) => (
                        <li key={out} className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                          <span>{out}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                      Executed action timeline
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-navy-muted">
                      {selectedCall.actions.map((act) => (
                        <li key={act}>{act}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
