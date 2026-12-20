import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface AudioVisualizerProps {
  mode: 'idle' | 'recording' | 'speaking' | 'processing';
  micAnalyser: AnalyserNode | null;
  playbackAnalyser: AnalyserNode | null;
  isMuted: boolean;
  reducedMotion: boolean;
}

const BAR_COUNT = 28;
const STATIC_BARS = Array.from({ length: BAR_COUNT }, (_, idx) => idx);

export function AudioVisualizer({
  mode,
  micAnalyser,
  playbackAnalyser,
  isMuted,
  reducedMotion,
}: AudioVisualizerProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser =
      mode === 'recording' && !isMuted
        ? micAnalyser
        : mode === 'speaking'
          ? playbackAnalyser
          : null;

    if (!analyser) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = Math.max(3, Math.floor((canvas.width - BAR_COUNT * 2) / BAR_COUNT));
      ctx.fillStyle = 'rgba(173, 199, 233, 0.35)';
      for (let i = 0; i < BAR_COUNT; i += 1) {
        const h = 4;
        const x = i * (barWidth + 2);
        const y = Math.floor((canvas.height - h) / 2);
        ctx.fillRect(x, y, barWidth, h);
      }
      return;
    }

    const bins = new Uint8Array(analyser.frequencyBinCount);
    let rafId = 0;

    const draw = (): void => {
      analyser.getByteFrequencyData(bins);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = Math.max(3, Math.floor((canvas.width - BAR_COUNT * 2) / BAR_COUNT));
      const step = Math.max(1, Math.floor(bins.length / BAR_COUNT));

      const rootStyle = getComputedStyle(document.documentElement);
      const coralToken = rootStyle.getPropertyValue('--fv-coral').trim();
      const powderToken = rootStyle.getPropertyValue('--fv-powder').trim();
      ctx.fillStyle =
        mode === 'recording' ? coralToken || 'currentColor' : powderToken || 'currentColor';

      for (let i = 0; i < BAR_COUNT; i += 1) {
        const rawLevel = bins[Math.min(bins.length - 1, i * step)] ?? 0;
        const ratio = rawLevel / 255;
        const barHeight = Math.max(4, Math.round(ratio * (canvas.height - 6)));
        const x = i * (barWidth + 2);
        const y = Math.floor((canvas.height - barHeight) / 2);
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isMuted, micAnalyser, mode, playbackAnalyser, reducedMotion]);

  const activeSourceLabel =
    mode === 'recording'
      ? isMuted
        ? 'Microphone muted'
        : 'Live microphone input waveform'
      : mode === 'speaking'
        ? 'AI voice playback meter'
        : mode === 'processing'
          ? 'Processing voice turn'
          : 'Audio level idle';

  return (
    <div
      aria-label={activeSourceLabel}
      className="flex h-12 items-center justify-between gap-3 rounded-xl border border-frost/15 bg-surface/5 px-3"
    >
      {reducedMotion ? (
        <div aria-hidden="true" className="flex flex-1 items-center gap-[3px]">
          {STATIC_BARS.map((idx) => (
            <span
              key={idx}
              className={cn(
                'h-1.5 flex-1 rounded-full',
                mode === 'recording' && !isMuted
                  ? 'bg-coral'
                  : mode === 'speaking'
                    ? 'bg-powder'
                    : 'bg-powder/35',
              )}
            />
          ))}
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          width={260}
          height={40}
          aria-hidden="true"
          className="h-10 w-full flex-1"
        />
      )}
      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-powder">
        {mode === 'recording' && isMuted ? 'Muted' : mode}
      </span>
    </div>
  );
}
