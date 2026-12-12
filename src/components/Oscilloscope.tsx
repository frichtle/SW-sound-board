import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { PHOSPHOR_HEX, type PhosphorColor } from '../data/sounds';

interface OscilloscopeProps {
  accentColor: PhosphorColor;
  isPlaying: boolean;
}

/**
 * Live HTML5 Canvas retro CRT oscilloscope driven by Web Audio AnalyserNode.
 */
export function Oscilloscope({ accentColor, isPlaying }: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorRef = useRef(PHOSPHOR_HEX[accentColor]);
  const playingRef = useRef(isPlaying);

  useEffect(() => {
    colorRef.current = PHOSPHOR_HEX[accentColor];
  }, [accentColor]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;
    let phase = 0;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      const midY = h / 2;

      // Dark recessed CRT phosphor screen background
      ctx.fillStyle = '#070B10';
      ctx.fillRect(0, 0, w, h);

      // Subtle tactical reticle grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
      ctx.lineWidth = Math.max(1, dpr * 0.75);
      const cols = 10;
      const rows = 4;
      ctx.beginPath();
      for (let i = 1; i < cols; i++) {
        const x = Math.round((w / cols) * i) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let j = 1; j < rows; j++) {
        const y = Math.round((h / rows) * j) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Center zero-axis line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      const analyser = soundEngine.getAnalyser();
      const strokeHex = colorRef.current;

      ctx.save();
      ctx.strokeStyle = strokeHex;
      ctx.lineWidth = 2.2 * dpr;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = strokeHex;
      ctx.shadowBlur = playingRef.current ? 10 * dpr : 4 * dpr;

      ctx.beginPath();
      if (analyser && !prefersReducedMotion) {
        if (!dataArray || dataArray.length !== analyser.fftSize) {
          dataArray = new Uint8Array(new ArrayBuffer(analyser.fftSize));
        }
        analyser.getByteTimeDomainData(dataArray);

        const sliceWidth = w / (dataArray.length - 1);
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          const y = midY + v * (h * 0.44);
          const x = i * sliceWidth;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
      } else {
        // Gentle idle horizon trace (flat if reduced motion)
        phase += 0.03;
        const amp = prefersReducedMotion ? 0 : playingRef.current ? h * 0.12 : h * 0.025;
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const x = (w / steps) * i;
          const y = midY + Math.sin(i * 0.35 + phase) * amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative h-24 sm:h-28 w-full overflow-hidden rounded-lg border border-[#263042] bg-[#070B10] shadow-inner">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Live sound waveform oscilloscope"
      />
      <div className="crt-scanlines pointer-events-none absolute inset-0" />
    </div>
  );
}
