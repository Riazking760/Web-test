import React, { useEffect, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface SkinTransformationStageProps {
  applyHeadline: string;
  resultHeadline: string;
  resultCopy: string;
}

const DARK_SPOTS = [
  { x: 0.28, y: 0.34, rx: 22, ry: 17, rot: 0.3, opacity: 0.58 },
  { x: 0.41, y: 0.58, rx: 14, ry: 12, rot: -0.4, opacity: 0.48 },
  { x: 0.58, y: 0.32, rx: 18, ry: 15, rot: 0.6, opacity: 0.52 },
  { x: 0.67, y: 0.62, rx: 25, ry: 19, rot: -0.2, opacity: 0.55 },
  { x: 0.76, y: 0.42, rx: 12, ry: 10, rot: 0.1, opacity: 0.42 },
  { x: 0.34, y: 0.72, rx: 11, ry: 9, rot: 0.5, opacity: 0.4 },
];

export const SkinTransformationStage: React.FC<SkinTransformationStageProps> = ({
  applyHeadline,
  resultHeadline,
  resultCopy,
}) => {
  const [revealPercent, setRevealPercent] = useState(56);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);

  // Update reveal smoothly when user drags or clicks across the macro canvas
  const updateFromPointer = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(8, Math.min(94, ((clientX - rect.left) / rect.width) * 100));
    setRevealPercent(Math.round(pct));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderSkin = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Base warm dermal canvas (before side: slightly dull/uneven; after side: luminous radiant peach-rose)
      const splitX = (revealPercent / 100) * w;

      // Left side (Treated with Ámbar Serum — luminous, even, dewy)
      const afterGrad = ctx.createLinearGradient(0, 0, w, h);
      afterGrad.addColorStop(0, '#F7D2C0');
      afterGrad.addColorStop(0.5, '#F0BEAA');
      afterGrad.addColorStop(1, '#E5AB94');
      ctx.fillStyle = afterGrad;
      ctx.fillRect(0, 0, w, h);

      // Right side (Untreated — slightly duller, uneven contrast)
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, w - splitX, h);
      ctx.clip();
      const beforeGrad = ctx.createLinearGradient(0, 0, w, h);
      beforeGrad.addColorStop(0, '#E8BA9F');
      beforeGrad.addColorStop(0.5, '#DDA488');
      beforeGrad.addColorStop(1, '#CE9074');
      ctx.fillStyle = beforeGrad;
      ctx.fillRect(splitX, 0, w - splitX, h);
      ctx.restore();

      // Subtle organic skin pore micro-texture
      ctx.fillStyle = 'rgba(130, 58, 32, 0.045)';
      const step = 18;
      for (let gx = 8; gx < w; gx += step) {
        for (let gy = 8; gy < h; gy += step) {
          const jitterX = Math.sin(gx * 0.37 + gy * 0.13) * 5;
          const jitterY = Math.cos(gx * 0.19 + gy * 0.41) * 5;
          ctx.beginPath();
          ctx.arc(gx + jitterX, gy + jitterY, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Hyperpigmentation spots (faded dramatically on the treated left side, visible on untreated right side)
      for (const spot of DARK_SPOTS) {
        const sx = spot.x * w;
        const sy = spot.y * h;
        const isTreated = sx < splitX;
        const effectiveAlpha = isTreated ? spot.opacity * 0.16 : spot.opacity;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(spot.rot);
        const spotGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, spot.rx);
        spotGrad.addColorStop(0, `rgba(116, 46, 20, ${effectiveAlpha})`);
        spotGrad.addColorStop(0.55, `rgba(142, 62, 28, ${effectiveAlpha * 0.65})`);
        spotGrad.addColorStop(1, 'rgba(142, 62, 28, 0)');
        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, spot.rx, spot.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Translucent golden serum sheen along the sweep boundary
      const serumSheen = ctx.createRadialGradient(
        splitX,
        h * 0.5,
        12,
        splitX,
        h * 0.5,
        Math.min(w, h) * 0.38
      );
      serumSheen.addColorStop(0, 'rgba(255, 198, 92, 0.48)');
      serumSheen.addColorStop(0.45, 'rgba(255, 136, 36, 0.20)');
      serumSheen.addColorStop(1, 'rgba(255, 136, 36, 0)');
      ctx.fillStyle = serumSheen;
      ctx.fillRect(0, 0, w, h);

      // Luminous serum droplet orb right on the sweep line
      const dropX = splitX;
      const dropY = h * 0.5;
      const dropR = 34;

      const orbGlow = ctx.createRadialGradient(dropX - 8, dropY - 10, 4, dropX, dropY, dropR);
      orbGlow.addColorStop(0, 'rgba(255, 252, 240, 0.92)');
      orbGlow.addColorStop(0.35, 'rgba(255, 205, 112, 0.62)');
      orbGlow.addColorStop(0.8, 'rgba(232, 102, 16, 0.42)');
      orbGlow.addColorStop(1, 'rgba(196, 68, 0, 0.18)');

      ctx.beginPath();
      ctx.arc(dropX, dropY, dropR, 0, Math.PI * 2);
      ctx.fillStyle = orbGlow;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 218, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Specular glint inside serum drop
      ctx.beginPath();
      ctx.ellipse(dropX - 11, dropY - 12, 7, 3.8, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
    };

    renderSkin();
    window.addEventListener('resize', renderSkin);
    return () => window.removeEventListener('resize', renderSkin);
  }, [revealPercent]);

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Left: Narrative transition copy */}
      <div className="space-y-6 lg:col-span-5">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-700">
            Clinical Application
          </p>
          <h2 className="font-display text-4xl font-semibold leading-[1.06] text-stone-900 sm:text-5xl [text-wrap:balance]">
            {revealPercent >= 50 ? resultHeadline : applyHeadline}
          </h2>
          <p className="max-w-md text-base leading-relaxed text-stone-600">{resultCopy}</p>
        </div>

        {/* Interactive ritual scrubber buttons */}
        <div className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-5">
          <button
            type="button"
            onClick={() => setRevealPercent(22)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              revealPercent < 50
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            Before Serum
          </button>
          <button
            type="button"
            onClick={() => setRevealPercent(84)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              revealPercent >= 50
                ? 'bg-orange-600 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            After 14 Days
          </button>
          <span className="ml-auto font-mono-tabular text-xs text-stone-500">
            {revealPercent}% Absorbed
          </span>
        </div>
      </div>

      {/* Right: Macro skin before/after interactive serum slider */}
      <div className="lg:col-span-7">
        <div
          ref={stageRef}
          onPointerDown={(e) => {
            draggingRef.current = true;
            updateFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) updateFromPointer(e.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerLeave={() => {
            draggingRef.current = false;
          }}
          role="slider"
          aria-label="Serum dark spot fading comparison slider"
          aria-valuemin={8}
          aria-valuemax={94}
          aria-valuenow={revealPercent}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setRevealPercent((p) => Math.max(8, p - 6));
            if (e.key === 'ArrowRight') setRevealPercent((p) => Math.min(94, p + 6));
          }}
          className="relative h-[360px] w-full cursor-ew-resize select-none overflow-hidden rounded-2xl border border-stone-200/80 shadow-[0_24px_60px_rgba(120,48,12,0.12)] sm:h-[430px] focus-visible:outline-2 focus-visible:outline-orange-600"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Subtle glass vertical divider */}
          <div
            className="pointer-events-none absolute inset-y-0 w-px bg-white/80 shadow-[0_0_16px_rgba(255,255,255,0.9)]"
            style={{ left: `${revealPercent}%` }}
          >
            <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-white/30 text-stone-900 backdrop-blur-md">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>

          {/* Crisp legible labels */}
          <div className="pointer-events-none absolute bottom-4 left-4 rounded-lg bg-stone-950/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            Spots Fade · Tone Evens
          </div>
          <div className="pointer-events-none absolute right-4 bottom-4 rounded-lg bg-stone-950/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            Untreated Dark Spots
          </div>
        </div>
      </div>
    </div>
  );
};
