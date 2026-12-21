import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Mic, Pause, Play, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { DEMO_SCENARIOS, type DemoScenarioId } from '@/data/demo';
import { LANGUAGE_OPTIONS, type LanguageCode } from '@/data/liveCall';
import { useDocumentTitle, useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { usePublicVoiceDemoTrigger } from '@/components/common/usePublicVoiceDemoTrigger';
import { Waveform } from '@/components/LiveCall/Waveform';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function DemoPage(): JSX.Element {
  useDocumentTitle('Interactive Product Demo');
  const { openDemo } = usePublicVoiceDemoTrigger();
  const reducedMotion = useReducedMotion();

  const [scenarioId, setScenarioId] = useState<DemoScenarioId>('breakdown');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [step, setStep] = useState<number>(() => (reducedMotion ? 3 : 1));
  const [isPlaying, setIsPlaying] = useState<boolean>(!reducedMotion);
  const [approvedByHuman, setApprovedByHuman] = useState<boolean>(false);

  const timerRef = useRef<number | null>(null);

  const scenario = DEMO_SCENARIOS.find((item) => item.id === scenarioId) ?? DEMO_SCENARIOS[0];
  const maxSteps = scenario.messages.length;

  const clearTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setStep(maxSteps);
      setIsPlaying(false);
      return;
    }
    if (!isPlaying || step >= maxSteps) {
      if (step >= maxSteps) setIsPlaying(false);
      return;
    }

    timerRef.current = window.setTimeout(() => {
      setStep((prev) => Math.min(maxSteps, prev + 1));
    }, 1150);

    return () => clearTimer();
  }, [isPlaying, step, maxSteps, reducedMotion, clearTimer]);

  const handleSelectScenario = (nextId: DemoScenarioId): void => {
    clearTimer();
    setScenarioId(nextId);
    setApprovedByHuman(false);
    if (reducedMotion) {
      setStep(DEMO_SCENARIOS.find((s) => s.id === nextId)?.messages.length ?? 3);
      setIsPlaying(false);
    } else {
      setStep(1);
      setIsPlaying(true);
    }
  };

  const handleStart = (): void => {
    if (step >= maxSteps) setStep(1);
    setIsPlaying(true);
  };

  const handlePause = (): void => {
    clearTimer();
    setIsPlaying(false);
  };

  const handleReplay = (): void => {
    clearTimer();
    setApprovedByHuman(false);
    if (reducedMotion) {
      setStep(maxSteps);
      setIsPlaying(false);
    } else {
      setStep(1);
      setIsPlaying(true);
    }
  };

  const handleReset = (): void => {
    clearTimer();
    setApprovedByHuman(false);
    setStep(reducedMotion ? maxSteps : 0);
    setIsPlaying(false);
  };

  const conversationComplete = step >= maxSteps;
  const outcomeReady = conversationComplete && (!scenario.requiresApproval || approvedByHuman);

  return (
    <>
      <PageHero
        eyebrow="Interactive Product Demo"
        badge="Simulated Walkthrough"
        titlePrefix="Walk through a simulated voice"
        titleHighlight="call"
        description="Choose a logistics scenario and language to inspect the simulated voice waveform, message transcript, shipment details, AI action timeline and human approval gate."
      />

      <section className="section-shell bg-grad-call animate-grad-shift text-navy">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-surface/90 p-4 shadow-sm">
            <div>
              <p className="text-sm font-semibold text-navy">
                Prefer speaking directly with FleetVoice AI?
              </p>
              <p className="text-xs text-navy-muted">
                Open the interactive voice assistant in English, Tamil, Hindi or Kannada — no
                sign-up needed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openDemo()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-coral px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] text-navy shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Let&apos;s Talk Live</span>
            </button>
          </div>

          {/* Scenario selector */}
          <div className="mb-5">
            <span className="mb-2 block text-xs font-bold uppercase tracking-[0.1em] text-navy-onBlue">
              1. Select logistics scenario (Simulated)
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Demo scenarios">
              {DEMO_SCENARIOS.map((item) => {
                const active = item.id === scenario.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectScenario(item.id)}
                    className={cn(
                      'min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                      active
                        ? 'border-navy bg-navy text-surface'
                        : 'border-navy/20 bg-surface text-navy hover:-translate-y-0.5',
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language tabs + Playback controls */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Tabs value={language} onValueChange={(v) => setLanguage(v as LanguageCode)}>
              <TabsList aria-label="Demo language">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <TabsTrigger key={opt.code} value={opt.code}>
                    {opt.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Playback controls">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleStart}
                disabled={isPlaying}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Start
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handlePause}
                disabled={!isPlaying}
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleReplay}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
            {/* Left: Simulated Conversation */}
            <div className="fv-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
                <div>
                  <strong className="block text-sm font-bold text-navy">
                    {scenario.label} · {scenario.shipment.vehicleId}
                  </strong>
                  <span className="text-xs text-navy-muted">{scenario.incidentStatus}</span>
                </div>
                <Badge>Simulated</Badge>
              </div>

              <Waveform active={isPlaying} reducedMotion={reducedMotion} />

              <div
                aria-live="polite"
                aria-label="Simulated demo conversation"
                className="mt-4 flex min-h-[240px] flex-col gap-3"
              >
                {step === 0 ? (
                  <p className="text-sm text-navy-muted">
                    Simulation reset. Press <strong>Start</strong> or <strong>Replay</strong> to
                    step through the conversation.
                  </p>
                ) : (
                  <AnimatePresence initial={false}>
                    {scenario.messages.slice(0, step).map((msg, idx) => {
                      const isAgent = msg.speaker === 'FleetVoice AI';
                      return (
                        <motion.div
                          key={`${scenario.id}-${language}-${idx}`}
                          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.28 }}
                          className={cn(
                            'max-w-[90%] rounded-2xl border px-3.5 py-2.5 text-sm leading-snug',
                            isAgent
                              ? 'border-navy/10 bg-frost text-navy'
                              : 'ml-auto border-coral-deep/20 bg-coral-soft text-navy',
                          )}
                        >
                          <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
                            {msg.speaker}
                          </span>
                          <span>{msg.text[language]}</span>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>

            {/* Right: Shipment Info + Action Timeline + Approval + Final Outcome */}
            <div className="flex flex-col gap-4">
              <div className="fv-card p-5">
                <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
                  <h2 className="font-display text-lg font-semibold text-navy">
                    Shipment information
                  </h2>
                  <Badge>Simulated</Badge>
                </div>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
                  <dt className="font-semibold text-navy-muted">Shipment ID</dt>
                  <dd className="font-bold text-navy">{scenario.shipment.shipmentId}</dd>
                  <dt className="font-semibold text-navy-muted">Vehicle</dt>
                  <dd className="text-navy">{scenario.shipment.vehicleId}</dd>
                  <dt className="font-semibold text-navy-muted">Route</dt>
                  <dd className="text-navy">{scenario.shipment.route}</dd>
                  <dt className="font-semibold text-navy-muted">Cargo</dt>
                  <dd className="text-navy">{scenario.shipment.cargo}</dd>
                  <dt className="font-semibold text-navy-muted">Scheduled ETA</dt>
                  <dd className="text-navy">{scenario.shipment.scheduledEta}</dd>
                </dl>
              </div>

              <div className="fv-card p-5">
                <h2 className="font-display text-lg font-semibold text-navy">
                  AI action timeline (Simulated)
                </h2>
                <ul className="mt-3 space-y-2 text-xs">
                  {scenario.timeline.map((item, idx) => {
                    const done =
                      step > idx || (conversationComplete && idx === scenario.timeline.length - 1);
                    return (
                      <li
                        key={item}
                        className={cn(
                          'flex items-center gap-2 rounded-lg border px-3 py-2 font-semibold',
                          done
                            ? 'border-success/25 bg-success-soft text-navy'
                            : 'border-navy/10 bg-frost text-navy-muted',
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            done ? 'text-success' : 'text-navy-muted/40',
                          )}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    );
                  })}
                </ul>

                {scenario.requiresApproval && conversationComplete ? (
                  <div className="mt-4 rounded-xl border border-coral-deep/25 bg-coral-soft/50 p-3.5">
                    <p className="text-xs font-semibold text-navy">{scenario.approvalPrompt}</p>
                    {approvedByHuman ? (
                      <p className="mt-2 text-xs font-bold text-success">
                        Dispatcher approval recorded (Simulated).
                      </p>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        className="mt-2.5"
                        onClick={() => setApprovedByHuman(true)}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        Approve Recovery Action
                      </Button>
                    )}
                  </div>
                ) : null}

                <div className="mt-4 rounded-xl border border-navy/10 bg-frost p-3.5 text-xs">
                  <strong className="block uppercase tracking-[0.08em] text-navy-muted">
                    Final simulated outcome
                  </strong>
                  <p className="mt-1 font-medium text-navy">
                    {outcomeReady
                      ? scenario.finalOutcome
                      : scenario.requiresApproval && conversationComplete
                        ? 'Waiting for simulated dispatcher approval above.'
                        : 'Running simulated call steps…'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
