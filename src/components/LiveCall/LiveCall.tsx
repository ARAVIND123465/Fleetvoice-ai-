import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Mic, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  LANGUAGE_OPTIONS,
  SIMULATED_CALL_TURNS,
  SIMULATED_OUTCOMES,
  type LanguageCode,
} from '@/data/liveCall';
import { useInView, useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { usePublicVoiceDemoTrigger } from '@/components/common/usePublicVoiceDemoTrigger';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Waveform } from './Waveform';

export function LiveCall(): JSX.Element {
  const { openDemo } = usePublicVoiceDemoTrigger();
  const { t, i18n } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [sectionRef, isInView] = useInView<HTMLElement>({ threshold: 0.25 });

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [visibleMessages, setVisibleMessages] = useState<number>(() =>
    reducedMotion ? SIMULATED_CALL_TURNS.length : 0,
  );
  const [completedOutcomes, setCompletedOutcomes] = useState<number>(() =>
    reducedMotion ? SIMULATED_OUTCOMES.length : 0,
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const timersRef = useRef<number[]>([]);
  const hasAutoPlayedRef = useRef<boolean>(false);

  const clearScheduledTimers = useCallback((): void => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const startPlayback = useCallback((): void => {
    clearScheduledTimers();

    if (reducedMotion) {
      setVisibleMessages(SIMULATED_CALL_TURNS.length);
      setCompletedOutcomes(SIMULATED_OUTCOMES.length);
      setIsPlaying(false);
      return;
    }

    setVisibleMessages(0);
    setCompletedOutcomes(0);
    setIsPlaying(true);

    SIMULATED_CALL_TURNS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setVisibleMessages(idx + 1);
      }, idx * 1000);
      timersRef.current.push(id);
    });

    SIMULATED_OUTCOMES.forEach((_, idx) => {
      const id = window.setTimeout(
        () => {
          setCompletedOutcomes(idx + 1);
          if (idx === SIMULATED_OUTCOMES.length - 1) {
            setIsPlaying(false);
          }
        },
        3100 + idx * 420,
      );
      timersRef.current.push(id);
    });
  }, [clearScheduledTimers, reducedMotion]);

  useEffect(() => {
    if (isInView && !hasAutoPlayedRef.current) {
      hasAutoPlayedRef.current = true;
      startPlayback();
    }
  }, [isInView, startPlayback]);

  useEffect(() => {
    if (reducedMotion) {
      clearScheduledTimers();
      setVisibleMessages(SIMULATED_CALL_TURNS.length);
      setCompletedOutcomes(SIMULATED_OUTCOMES.length);
      setIsPlaying(false);
    }
  }, [reducedMotion, clearScheduledTimers]);

  useEffect(() => () => clearScheduledTimers(), [clearScheduledTimers]);

  const handleLanguageChange = (nextCode: string): void => {
    const code = nextCode as LanguageCode;
    setLanguage(code);
    void i18n.changeLanguage(code);
    startPlayback();
  };

  return (
    <section
      id="call"
      ref={sectionRef}
      className="section-shell bg-grad-call animate-grad-shift text-navy"
    >
      <div className="mx-auto max-w-[1100px] px-5">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-onBlue">
            Voice AI Agents
          </span>
          <Badge>Simulated</Badge>
        </div>

        <Reveal>
          <h2 className="heading-grad font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            Experience FleetVoice AI in <span className="gradient-text">action</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mb-7 mt-3 max-w-[600px] text-[17px] text-navy-onBlue">
            Select a language to inspect a simulated driver verification, breakdown report, depot
            notification and recovery approval call.
          </p>
        </Reveal>

        <Tabs value={language} onValueChange={handleLanguageChange}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <TabsList aria-label="Call language">
              {LANGUAGE_OPTIONS.map((opt) => (
                <TabsTrigger key={opt.code} value={opt.code}>
                  {opt.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <Button type="button" variant="ghost" size="sm" onClick={startPlayback}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay Conversation
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="fv-card min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
                <div>
                  <strong className="block text-sm font-bold text-navy">
                    KA-01 · Shipment SHP-4812 · Breakdown near Salem
                  </strong>
                  <span className="text-xs text-navy-muted">
                    Simulated conversation · {t('call.languageName')}
                  </span>
                </div>
                <Badge>Simulated</Badge>
              </div>

              <Waveform active={isPlaying} reducedMotion={reducedMotion} />

              <div
                aria-live="polite"
                aria-label="Simulated call transcript"
                className="mt-4 flex min-h-[210px] flex-col gap-2.5"
              >
                <AnimatePresence initial={false}>
                  {SIMULATED_CALL_TURNS.slice(0, visibleMessages).map((turn) => {
                    const isDriver = turn.speaker === 'driver';
                    return (
                      <motion.div
                        key={`${language}-${turn.id}`}
                        initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.32 }}
                        className={cn(
                          'max-w-[88%] rounded-2xl border px-3.5 py-2.5 text-sm leading-snug',
                          isDriver
                            ? 'ml-auto border-coral-deep/20 bg-coral-soft text-navy'
                            : 'border-navy/10 bg-frost text-navy',
                        )}
                      >
                        <span
                          className={cn(
                            'mb-0.5 block text-[11px] font-bold uppercase tracking-[0.06em]',
                            isDriver ? 'text-coral-ink' : 'text-navy-muted',
                          )}
                        >
                          {isDriver ? t('call.driverSpeaker') : t('call.agentSpeaker')}
                        </span>
                        <span>{t(turn.textKey)}</span>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            <div className="fv-card min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
                <h3 className="font-display text-xl font-semibold text-navy">
                  Authorized workflow outcomes
                </h3>
                <Badge>Simulated</Badge>
              </div>

              <ul aria-label="Simulated call outcomes" className="mt-4 grid gap-2.5">
                {SIMULATED_OUTCOMES.map((outcome, idx) => {
                  const done = idx < completedOutcomes;
                  return (
                    <li
                      key={outcome.id}
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors duration-300',
                        done
                          ? 'border-success/30 bg-success-soft text-navy'
                          : 'border-navy/10 bg-frost/70 text-navy-muted',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'grid h-5 w-5 shrink-0 place-items-center rounded-full border-[1.5px]',
                          done
                            ? 'border-success bg-success text-surface'
                            : 'border-navy/20 bg-surface text-transparent',
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{outcome.label}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
                <p className="text-xs text-navy-muted">
                  Simulated conversation and workflow updates for demonstration only.
                </p>
                <button
                  type="button"
                  onClick={() => openDemo('breakdown-salem')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-coral px-3 py-1.5 text-xs font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Let&apos;s Talk Live</span>
                </button>
              </div>
            </div>
          </div>
        </Tabs>
      </div>
    </section>
  );
}
