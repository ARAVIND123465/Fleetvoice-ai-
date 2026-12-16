import { useState } from 'react';
import { LANGUAGE_OPTIONS, type LanguageCode } from '@/data/liveCall';
import { VOICE_AGENT_ROLES } from '@/data/productPages';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { FinalCTA } from '@/components/FinalCTA';
import { LiveCall } from '@/components/LiveCall';
import { Badge } from '@/components/ui/badge';

const OUTCOME_TIMELINE = [
  'Call initiated with verified driver or receiver number',
  'Driver identity and shipment ID confirmed in local language',
  'Root cause and ETA impact structured for dispatch',
  'TMS updated or escalated for human recovery approval',
];

export default function VoiceAgentsPage(): JSX.Element {
  useDocumentTitle('Voice AI Agents');

  const [direction, setDirection] = useState<'Outbound' | 'Inbound'>('Outbound');
  const [selectedLang, setSelectedLang] = useState<LanguageCode>('ta');
  const [approvalMode, setApprovalMode] = useState<'auto' | 'human'>('human');

  const langLabel = LANGUAGE_OPTIONS.find((item) => item.code === selectedLang)?.label ?? 'English';

  return (
    <>
      <PageHero
        eyebrow="Voice AI Agents"
        badge="Simulated"
        titlePrefix="Multilingual voice agents built for"
        titleHighlight="roadside"
        titleSuffix="and dock calls"
        description="Configure inbound and outbound voice agents that verify drivers, report breakdowns, coordinate warehouse bays and deliver customer ETA updates."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
        secondaryAction={{ label: 'View Solutions', to: '/solutions' }}
      />

      {/* Inbound & Outbound Agent Roles */}
      <section className="section-shell bg-grad-light text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <Reveal>
            <h2 className="heading-grad font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Inbound and outbound <span className="gradient-text">coverage</span>
            </h2>
          </Reveal>
          <p className="mb-8 mt-3 max-w-[580px] text-[17px] text-navy-muted">
            Run scheduled outbound check-ins and handle inbound breakdown reports without holding on
            dispatch phone lines.
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {VOICE_AGENT_ROLES.map((role, idx) => (
              <Reveal key={role.id} delay={idx * 0.07}>
                <TiltCard className="h-full">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-navy">{role.title}</h3>
                    <Badge>{role.direction}</Badge>
                  </div>
                  <p className="mt-2 text-[15px] text-navy-muted">{role.summary}</p>
                  <p className="mt-4 rounded-xl border border-navy/10 bg-frost px-3 py-2 text-xs font-semibold text-navy">
                    Outcome: {role.outcome}
                  </p>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Simulated Conversation (reused from landing page) */}
      <LiveCall />

      {/* Agent Configuration Preview + Outcome Timeline */}
      <section className="relative z-10 py-14">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="fv-card">
              <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
                <h2 className="font-display text-2xl font-semibold text-navy">
                  Agent configuration preview
                </h2>
                <Badge>Simulated</Badge>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-[0.1em] text-navy-muted">
                    Call direction
                  </span>
                  <div className="mt-2 flex gap-2">
                    {(['Outbound', 'Inbound'] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        aria-pressed={direction === dir}
                        onClick={() => setDirection(dir)}
                        className={cn(
                          'min-h-[40px] rounded-full border px-4 text-sm font-semibold transition-colors',
                          direction === dir
                            ? 'border-navy bg-navy text-surface'
                            : 'border-navy/20 bg-frost text-navy',
                        )}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase tracking-[0.1em] text-navy-muted">
                    Primary driver language
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        aria-pressed={selectedLang === opt.code}
                        onClick={() => setSelectedLang(opt.code)}
                        className={cn(
                          'min-h-[40px] rounded-full border px-3.5 text-xs font-semibold transition-colors',
                          selectedLang === opt.code
                            ? 'border-navy bg-navy text-surface'
                            : 'border-navy/20 bg-frost text-navy',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase tracking-[0.1em] text-navy-muted">
                    Escalation policy
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={approvalMode === 'human'}
                      onClick={() => setApprovalMode('human')}
                      className={cn(
                        'min-h-[40px] rounded-full border px-3.5 text-xs font-semibold',
                        approvalMode === 'human'
                          ? 'border-navy bg-navy text-surface'
                          : 'border-navy/20 bg-frost text-navy',
                      )}
                    >
                      Require human recovery approval
                    </button>
                    <button
                      type="button"
                      aria-pressed={approvalMode === 'auto'}
                      onClick={() => setApprovalMode('auto')}
                      className={cn(
                        'min-h-[40px] rounded-full border px-3.5 text-xs font-semibold',
                        approvalMode === 'auto'
                          ? 'border-navy bg-navy text-surface'
                          : 'border-navy/20 bg-frost text-navy',
                      )}
                    >
                      Auto-update ETA only
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-navy/10 bg-frost p-3.5 text-xs text-navy">
                  <strong>Preview rule:</strong> {direction} agent speaks{' '}
                  <strong>{langLabel}</strong> and{' '}
                  {approvalMode === 'human'
                    ? 'pauses dispatch actions for dispatcher sign-off.'
                    : 'updates customer ETA automatically within policy.'}
                </div>
              </div>
            </div>

            <div className="fv-card">
              <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
                <h2 className="font-display text-2xl font-semibold text-navy">
                  Conversation outcome timeline
                </h2>
                <Badge>Simulated</Badge>
              </div>

              <ol className="mt-5 space-y-4">
                {OUTCOME_TIMELINE.map((step, index) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-frost">
                      0{index + 1}
                    </span>
                    <span className="pt-0.5 text-sm font-medium text-navy">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
