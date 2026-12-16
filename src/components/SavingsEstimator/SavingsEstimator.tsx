import { useState } from 'react';
import { calculateSavings } from '@/lib/estimator';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';

export function SavingsEstimator(): JSX.Element {
  const [callsPerDay, setCallsPerDay] = useState<number>(400);
  const [minutesPerCall, setMinutesPerCall] = useState<number>(3);
  const [aiSharePercent, setAiSharePercent] = useState<number>(60);

  const { monthlyHoursFreed, equivalentShifts } = calculateSavings({
    callsPerDay,
    minutesPerCall,
    aiSharePercent,
  });

  return (
    <section id="roi" className="section-shell bg-grad-roi animate-grad-shift text-navy">
      <div className="mx-auto max-w-[1100px] px-5">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-onBlue">
            Savings Estimator
          </span>
          <Badge>Illustrative estimate</Badge>
        </div>

        <Reveal>
          <h2 className="heading-grad font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            Calculate your potential time <span className="gradient-text">savings</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mb-9 mt-3 max-w-[580px] text-[17px] text-navy-onBlue">
            Adjust daily call volume, average call length and automated share to estimate dispatcher
            hours freed each month.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="fv-card">
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold text-navy">
                <span id="label-calls">Calls per day</span>
                <output htmlFor="slider-calls" className="font-extrabold">
                  {callsPerDay.toLocaleString('en-US')}
                </output>
              </div>
              <Slider
                id="slider-calls"
                min={50}
                max={2000}
                step={50}
                value={[callsPerDay]}
                onValueChange={(vals) => setCallsPerDay(vals[0] ?? 400)}
                thumbLabel="Calls per day"
                thumbLabelledBy="label-calls"
              />
              <div className="flex justify-between text-xs text-navy-muted" aria-hidden="true">
                <span>50</span>
                <span>2,000</span>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold text-navy">
                <span id="label-minutes">Minutes per call</span>
                <output htmlFor="slider-minutes" className="font-extrabold">
                  {minutesPerCall} min
                </output>
              </div>
              <Slider
                id="slider-minutes"
                min={1}
                max={8}
                step={1}
                value={[minutesPerCall]}
                onValueChange={(vals) => setMinutesPerCall(vals[0] ?? 3)}
                thumbLabel="Minutes per call"
                thumbLabelledBy="label-minutes"
              />
              <div className="flex justify-between text-xs text-navy-muted" aria-hidden="true">
                <span>1 min</span>
                <span>8 min</span>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold text-navy">
                <span id="label-share">Share handled by AI</span>
                <output htmlFor="slider-share" className="font-extrabold">
                  {aiSharePercent}%
                </output>
              </div>
              <Slider
                id="slider-share"
                min={20}
                max={90}
                step={5}
                value={[aiSharePercent]}
                onValueChange={(vals) => setAiSharePercent(vals[0] ?? 60)}
                thumbLabel="Share handled by AI"
                thumbLabelledBy="label-share"
              />
              <div className="flex justify-between text-xs text-navy-muted" aria-hidden="true">
                <span>20%</span>
                <span>90%</span>
              </div>
            </div>
          </div>

          <div aria-live="polite" className="fv-card flex flex-col justify-center">
            <span className="mb-2 text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
              Staff hours freed per month
            </span>
            <div className="font-sans text-[clamp(42px,5.8vw,68px)] font-extrabold leading-none tracking-[-0.05em] text-navy">
              <span data-testid="monthly-hours">{monthlyHoursFreed.toLocaleString('en-US')}</span>{' '}
              <span className="text-[0.36em] font-bold">hrs</span>
            </div>
            <p className="mt-3 text-[15px] text-navy-muted">
              Equivalent to ~{equivalentShifts.toLocaleString('en-US')} eight-hour dispatcher shifts
              across 26 working days. Illustrative calculation only.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
