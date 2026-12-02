import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import type { ProductConfig, ThemeAccent } from '../types/store';
import { AmberBottleVisual } from './AmberBottleVisual';
import { BloodOrangeVisual } from './BloodOrangeVisual';

interface ScrollCinemaStageProps {
  product: ProductConfig;
  activePrice: number;
  activeVolume: string;
  onOrderClick: () => void;
  onChapterProgress?: (progress: number) => void;
}

const THEME_COLORS: Record<
  ThemeAccent,
  { bright: string; mid: string; deep: string; wave: string; gold: string }
> = {
  'blood-orange': {
    bright: '#FF6A12',
    mid: '#E64200',
    deep: '#8E1A00',
    wave: 'rgba(255, 224, 168, 0.36)',
    gold: '#FFB838',
  },
  'tangerine-gold': {
    bright: '#FF9826',
    mid: '#EA5B00',
    deep: '#982B00',
    wave: 'rgba(255, 236, 182, 0.38)',
    gold: '#FFD05B',
  },
  'crimson-amber': {
    bright: '#FF5628',
    mid: '#C92700',
    deep: '#6C0C00',
    wave: 'rgba(255, 206, 174, 0.34)',
    gold: '#FF9A3C',
  },
};

const SKIN_SPOTS = [
  { x: 0.24, y: 0.36, rx: 30, ry: 22, rot: 0.25, alpha: 0.56 },
  { x: 0.36, y: 0.62, rx: 19, ry: 15, rot: -0.35, alpha: 0.48 },
  { x: 0.52, y: 0.28, rx: 24, ry: 18, rot: 0.5, alpha: 0.52 },
  { x: 0.61, y: 0.54, rx: 32, ry: 24, rot: -0.2, alpha: 0.58 },
  { x: 0.74, y: 0.40, rx: 16, ry: 13, rot: 0.15, alpha: 0.46 },
  { x: 0.46, y: 0.74, rx: 15, ry: 12, rot: 0.4, alpha: 0.44 },
  { x: 0.69, y: 0.70, rx: 21, ry: 16, rot: -0.4, alpha: 0.42 },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export const ScrollCinemaStage: React.FC<ScrollCinemaStageProps> = ({
  product,
  activePrice,
  activeVolume,
  onOrderClick,
  onChapterProgress,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressValueRef = useRef(0);
  const [activeChapter, setActiveChapter] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 26,
    mass: 0.35,
  });

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    progressValueRef.current = latest;
    onChapterProgress?.(latest);
    if (latest < 0.18) setActiveChapter(0);
    else if (latest < 0.39) setActiveChapter(1);
    else if (latest < 0.58) setActiveChapter(2);
    else if (latest < 0.85) setActiveChapter(3);
    else setActiveChapter(4);
  });

  // Transform controls for HTML bottle & blood orange elements layered inside sticky viewport
  const bottleOpacity = useTransform(smoothProgress, [0, 0.35, 0.44], [1, 1, 0]);
  const bottleX = useTransform(smoothProgress, [0, 0.16, 0.32, 0.44], ['0%', '-12%', '-16%', '-22%']);
  const bottleY = useTransform(smoothProgress, [0, 0.25, 0.44], ['0%', '2%', '-6%']);
  const bottleScale = useTransform(smoothProgress, [0, 0.22, 0.42], [1, 0.94, 0.84]);
  const bottleRotate = useTransform(smoothProgress, [0, 0.24, 0.38], [0, -2.5, -5]);

  const orangeOpacity = useTransform(smoothProgress, [0.16, 0.22, 0.36, 0.43], [0, 1, 1, 0]);
  const orangeX = useTransform(smoothProgress, [0.16, 0.28, 0.42], ['26%', '14%', '18%']);
  const orangeY = useTransform(smoothProgress, [0.16, 0.28, 0.38], ['-48%', '8%', '14%']);
  const orangeRotate = useTransform(smoothProgress, [0.16, 0.38], [-18, 12]);
  const orangeScale = useTransform(smoothProgress, [0.16, 0.28, 0.42], [0.85, 1.04, 0.9]);

  // Text Beat Opacities
  const heroCopyOpacity = useTransform(smoothProgress, [0, 0.12, 0.18], [1, 1, 0]);
  const heroCopyY = useTransform(smoothProgress, [0, 0.18], [0, -28]);

  const orangeCopyOpacity = useTransform(smoothProgress, [0.19, 0.24, 0.34, 0.4], [0, 1, 1, 0]);
  const orangeCopyY = useTransform(smoothProgress, [0.19, 0.25, 0.4], [24, 0, -24]);

  const macroCopyOpacity = useTransform(smoothProgress, [0.41, 0.46, 0.54, 0.59], [0, 1, 1, 0]);
  const macroCopyY = useTransform(smoothProgress, [0.41, 0.46, 0.59], [20, 0, -20]);

  const applyCopyOpacity = useTransform(smoothProgress, [0.58, 0.62, 0.69, 0.73], [0, 1, 1, 0]);
  const resultCopyOpacity = useTransform(smoothProgress, [0.71, 0.75, 0.85, 0.91], [0, 1, 1, 0]);

  // Final wipe to studio alabaster white (#F6F4F0)
  const studioWipeOpacity = useTransform(smoothProgress, [0.88, 0.98], [0, 1]);

  // 60FPS Canvas Renderer synced to progressValueRef
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = THEME_COLORS[product.themeAccent] ?? THEME_COLORS['blood-orange'];
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 1;
    let height = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (timeMs: number) => {
      const p = progressValueRef.current;
      const t = prefersReduced ? 0 : timeMs * 0.001;

      ctx.clearRect(0, 0, width, height);

      // 1. Fiery Blood-Orange Studio Liquid & Overhead Golden Droplet (p: 0 -> 0.60)
      if (p < 0.64) {
        const bgGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.42,
          20,
          width * 0.5,
          height * 0.52,
          Math.max(width, height) * 0.85
        );
        bgGrad.addColorStop(0, palette.bright);
        bgGrad.addColorStop(0.5, palette.mid);
        bgGrad.addColorStop(1, palette.deep);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Perspective morph: front-facing glass pedestal (0.22) -> top-down overhead circles (1.0)
        const overheadBlend = smoothstep(0.36, 0.48, p);
        const aspectRatioY = lerp(0.21, 1.0, overheadBlend);
        const rippleCenterX = lerp(width * 0.5, width * 0.56, smoothstep(0.16, 0.34, p));
        const rippleCenterY = lerp(height * 0.72, height * 0.5, overheadBlend);

        // Translucent submerged glass pedestal disc (Scene 1)
        const discAlpha = 1 - smoothstep(0.28, 0.42, p);
        if (discAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = discAlpha;
          const discRx = Math.min(width * 0.34, 340);
          const discRy = discRx * 0.22;
          const discGrad = ctx.createRadialGradient(
            rippleCenterX,
            rippleCenterY,
            discRx * 0.2,
            rippleCenterX,
            rippleCenterY,
            discRx
          );
          discGrad.addColorStop(0, 'rgba(255, 224, 168, 0.16)');
          discGrad.addColorStop(0.84, 'rgba(255, 198, 128, 0.28)');
          discGrad.addColorStop(1, 'rgba(255, 244, 214, 0.46)');
          ctx.beginPath();
          ctx.ellipse(rippleCenterX, rippleCenterY, discRx, discRy, 0, 0, Math.PI * 2);
          ctx.fillStyle = discGrad;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 242, 212, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }

        // Scroll-triggered falling golden drop onto pedestal (p: 0.08 -> 0.19)
        if (p > 0.06 && p < 0.21) {
          const dropPhase = smoothstep(0.06, 0.16, p);
          const dropY = lerp(height * 0.24, rippleCenterY - 8, dropPhase);
          const dropAlpha = 1 - smoothstep(0.15, 0.2, p);
          ctx.save();
          ctx.globalAlpha = dropAlpha;
          const dGrad = ctx.createRadialGradient(
            rippleCenterX + 115,
            dropY - 3,
            1,
            rippleCenterX + 115,
            dropY,
            14
          );
          dGrad.addColorStop(0, '#FFF8DC');
          dGrad.addColorStop(0.5, palette.gold);
          dGrad.addColorStop(1, palette.mid);
          ctx.fillStyle = dGrad;
          ctx.beginPath();
          ctx.arc(rippleCenterX + 115, dropY, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Concentric liquid ripple rings (intensify on splash & overhead zoom)
        const ringCount = 9;
        const maxR = Math.max(width, height) * lerp(0.45, 0.68, overheadBlend);
        for (let i = 0; i < ringCount; i++) {
          const phase = (i / ringCount + t * 0.11 + p * 1.4) % 1;
          const rx = 46 + phase * maxR;
          const ry = rx * aspectRatioY;
          const alpha = Math.sin(phase * Math.PI) * lerp(0.38, 0.62, overheadBlend);

          ctx.save();
          ctx.beginPath();
          ctx.ellipse(rippleCenterX, rippleCenterY, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = palette.wave;
          ctx.globalAlpha = Math.max(0.05, alpha);
          ctx.lineWidth = lerp(1.5, 3.2, overheadBlend) * (1.2 - phase * 0.5);
          ctx.stroke();
          ctx.restore();
        }

        // Overhead Golden Amber Serum Sphere (Scene 3: p 0.38 -> 0.60)
        const orbAlpha = smoothstep(0.37, 0.45, p) * (1 - smoothstep(0.55, 0.62, p));
        if (orbAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = orbAlpha;
          const orbR = Math.min(width, height) * lerp(0.11, 0.16, smoothstep(0.4, 0.54, p));

          // Soft halo shadow under floating droplet
          const shadowGrad = ctx.createRadialGradient(
            rippleCenterX + 8,
            rippleCenterY + 14,
            orbR * 0.3,
            rippleCenterX + 8,
            rippleCenterY + 14,
            orbR * 1.5
          );
          shadowGrad.addColorStop(0, 'rgba(94, 24, 0, 0.45)');
          shadowGrad.addColorStop(1, 'rgba(94, 24, 0, 0)');
          ctx.fillStyle = shadowGrad;
          ctx.beginPath();
          ctx.arc(rippleCenterX + 8, rippleCenterY + 14, orbR * 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Translucent amber golden sphere
          const orbGrad = ctx.createRadialGradient(
            rippleCenterX - orbR * 0.28,
            rippleCenterY - orbR * 0.3,
            orbR * 0.08,
            rippleCenterX,
            rippleCenterY,
            orbR
          );
          orbGrad.addColorStop(0, '#FFFDF0');
          orbGrad.addColorStop(0.22, '#FFE082');
          orbGrad.addColorStop(0.58, '#F58216');
          orbGrad.addColorStop(0.88, '#D84B00');
          orbGrad.addColorStop(1, '#9E2A00');

          ctx.beginPath();
          ctx.arc(rippleCenterX, rippleCenterY, orbR, 0, Math.PI * 2);
          ctx.fillStyle = orbGrad;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 244, 214, 0.72)';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Glossy window specular reflection on sphere
          ctx.beginPath();
          ctx.ellipse(
            rippleCenterX - orbR * 0.32,
            rippleCenterY - orbR * 0.34,
            orbR * 0.22,
            orbR * 0.12,
            -0.65,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fill();
          ctx.restore();
        }
      }

      // 2. Macro Skin & Serum Sweep Spot-Fade Scene (p: 0.54 -> 0.94)
      const skinAlpha = smoothstep(0.54, 0.61, p);
      if (skinAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = skinAlpha;

        // Sweep progress: serum spreads smoothly across skin from 0.63 -> 0.82
        const sweep = smoothstep(0.63, 0.82, p);
        const sweepX = lerp(width * 0.16, width * 0.92, sweep);

        // Warm radiant dermal base
        const skinGrad = ctx.createLinearGradient(0, 0, width, height);
        skinGrad.addColorStop(0, '#F6D3C1');
        skinGrad.addColorStop(0.5, '#EDB9A3');
        skinGrad.addColorStop(1, '#DF9F86');
        ctx.fillStyle = skinGrad;
        ctx.fillRect(0, 0, width, height);

        // Subtle dermal pore micro-grain across frame
        ctx.fillStyle = 'rgba(136, 62, 34, 0.045)';
        const step = 20;
        for (let gx = 10; gx < width; gx += step) {
          for (let gy = 10; gy < height; gy += step) {
            const jx = Math.sin(gx * 0.31 + gy * 0.17) * 5;
            const jy = Math.cos(gx * 0.19 + gy * 0.41) * 5;
            ctx.beginPath();
            ctx.arc(gx + jx, gy + jy, 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Organic hyperpigmentation spots that fade as the serum sweep passes them
        for (const spot of SKIN_SPOTS) {
          const sx = spot.x * width;
          const sy = spot.y * height;
          const passed = clamp01((sweepX - sx + 80) / 160);
          const fadeFactor = lerp(1, 0.12, passed);
          const radiusScale = lerp(1, 0.72, passed);
          const a = spot.alpha * fadeFactor;

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(spot.rot);
          const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, spot.rx * radiusScale);
          sg.addColorStop(0, `rgba(112, 42, 18, ${a})`);
          sg.addColorStop(0.55, `rgba(138, 58, 26, ${a * 0.62})`);
          sg.addColorStop(1, 'rgba(138, 58, 26, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.ellipse(0, 0, spot.rx * radiusScale, spot.ry * radiusScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Luminous hydrated serum film trail behind the sweep
        const trailGrad = ctx.createLinearGradient(0, 0, sweepX, 0);
        trailGrad.addColorStop(0, 'rgba(255, 214, 152, 0.12)');
        trailGrad.addColorStop(0.7, 'rgba(255, 186, 98, 0.24)');
        trailGrad.addColorStop(1, 'rgba(255, 166, 68, 0)');
        ctx.fillStyle = trailGrad;
        ctx.fillRect(0, 0, sweepX, height);

        // Glistening translucent serum pool / gliding droplet orb on the sweep front
        const poolX = lerp(width * 0.5, sweepX, smoothstep(0.62, 0.76, p));
        const poolY = height * 0.5;
        const poolR = lerp(52, 34, sweep);

        const poolGrad = ctx.createRadialGradient(
          poolX - poolR * 0.25,
          poolY - poolR * 0.28,
          4,
          poolX,
          poolY,
          poolR
        );
        poolGrad.addColorStop(0, 'rgba(255, 252, 242, 0.92)');
        poolGrad.addColorStop(0.35, 'rgba(255, 206, 118, 0.64)');
        poolGrad.addColorStop(0.78, 'rgba(232, 102, 16, 0.36)');
        poolGrad.addColorStop(1, 'rgba(216, 78, 0, 0)');

        ctx.beginPath();
        ctx.ellipse(poolX, poolY, poolR * (1 + sweep * 0.35), poolR * (1 - sweep * 0.15), 0, 0, Math.PI * 2);
        ctx.fillStyle = poolGrad;
        ctx.fill();

        // Crisp wet specular glint on the serum pool
        ctx.beginPath();
        ctx.ellipse(
          poolX - poolR * 0.28,
          poolY - poolR * 0.3,
          poolR * 0.22,
          poolR * 0.11,
          -0.5,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();

        // Subtle warm fingertip silhouette gliding in during smoothing phase (p 0.64 -> 0.80)
        const fingerAlpha = smoothstep(0.63, 0.69, p) * (1 - smoothstep(0.78, 0.84, p));
        if (fingerAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = fingerAlpha * 0.92;
          const fx = poolX + 42;
          const fy = poolY + 8;
          const fingerGrad = ctx.createLinearGradient(fx - 35, fy - 50, fx + 150, fy + 90);
          fingerGrad.addColorStop(0, '#F6C8B2');
          fingerGrad.addColorStop(0.45, '#E9B199');
          fingerGrad.addColorStop(1, '#D6957B');

          ctx.beginPath();
          ctx.moveTo(fx + 220, fy - 42);
          ctx.quadraticCurveTo(fx + 38, fy - 48, fx - 14, fy - 14);
          ctx.quadraticCurveTo(fx - 34, fy + 2, fx - 14, fy + 20);
          ctx.quadraticCurveTo(fx + 44, fy + 48, fx + 220, fy + 44);
          ctx.closePath();
          ctx.fillStyle = fingerGrad;
          ctx.shadowColor = 'rgba(116, 44, 18, 0.22)';
          ctx.shadowBlur = 24;
          ctx.fill();

          // Soft natural fingernail highlight
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.ellipse(fx + 14, fy - 4, 20, 13, 0.04, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 240, 232, 0.55)';
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      if (!prefersReduced) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    animId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [product.themeAccent]);

  const scrollToFraction = (fraction: number) => {
    const el = trackRef.current;
    if (!el) return;
    const start = el.offsetTop;
    const totalScrollable = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: start + totalScrollable * fraction,
      behavior: 'smooth',
    });
  };

  const chapters = [
    { label: 'Bottle', fraction: 0.0 },
    { label: 'Blood Orange', fraction: 0.27 },
    { label: 'Droplet', fraction: 0.47 },
    { label: 'Skin Ritual', fraction: 0.74 },
  ];

  return (
    <section ref={trackRef} id="hero" className="relative h-[500vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Full-screen 60fps Canvas Backdrop */}
        <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

        {/* Upright Ámbar Serum Bottle (Scenes 1 & 2) */}
        <motion.div
          style={{
            opacity: bottleOpacity,
            x: bottleX,
            y: bottleY,
            scale: bottleScale,
            rotate: bottleRotate,
          }}
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        >
          <div className="mt-8 w-[200px] sm:w-[245px] lg:w-[275px]">
            {product.heroImageUrl ? (
              <img
                src={product.heroImageUrl}
                alt={product.productName}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[420px] w-auto object-contain drop-shadow-[0_32px_44px_rgba(82,14,0,0.42)]"
              />
            ) : (
              <AmberBottleVisual
                mode="radiant"
                brandName={product.brandName}
                volumeLabel={activeVolume}
              />
            )}
          </div>
        </motion.div>

        {/* Descending Blood Orange Slice (Scene 2) */}
        <motion.div
          style={{
            opacity: orangeOpacity,
            x: orangeX,
            y: orangeY,
            rotate: orangeRotate,
            scale: orangeScale,
          }}
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
        >
          <div className="w-[180px] sm:w-[230px] lg:w-[260px]">
            <BloodOrangeVisual />
          </div>
        </motion.div>

        {/* EDITORIAL OVERLAY BEATS (Left side just like the video!) */}
        <div className="pointer-events-none relative z-20 mx-auto flex h-full max-w-7xl items-center px-6 lg:px-12">
          <div className="relative w-full max-w-md">
            {/* Beat 1: Hero Opening (00:00) */}
            <motion.div
              style={{ opacity: heroCopyOpacity, y: heroCopyY }}
              className="pointer-events-auto space-y-4 text-white"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-100/90">
                {product.productTagline}
              </p>
              <h1 className="font-display text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl [text-wrap:balance]">
                {product.heroHeadline}
              </h1>
              <p className="max-w-sm text-sm leading-relaxed text-orange-50/90">
                {product.heroSubcopy}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#shop"
                  className="inline-flex cursor-pointer items-center justify-center rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#C83800] shadow-md transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  Order Serum · {product.currency}
                  {activePrice}
                </a>
                <button
                  type="button"
                  onClick={() => scrollToFraction(0.27)}
                  className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                >
                  Scroll to Explore
                </button>
              </div>
            </motion.div>

            {/* Beat 2: Blood orange, in a dropper. (00:02) */}
            <motion.div
              style={{ opacity: orangeCopyOpacity, y: orangeCopyY }}
              className="absolute inset-0 flex flex-col justify-center space-y-3 text-white"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-100/85">
                Sicilian Harvest
              </p>
              <h2 className="font-display text-4xl font-semibold leading-[1.04] sm:text-5xl [text-wrap:balance]">
                {product.storyOrangeHeadline}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-orange-50/90">
                {product.storyOrangeCopy}
              </p>
            </motion.div>

            {/* Beat 3: Dark spots. Uneven tone. (00:04) */}
            <motion.div
              style={{ opacity: macroCopyOpacity, y: macroCopyY }}
              className="absolute inset-0 flex flex-col justify-center space-y-3 text-white"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-100/85">
                Targeted Cellular Radiance
              </p>
              <h2 className="font-display text-4xl font-semibold leading-[1.04] sm:text-5xl [text-wrap:balance]">
                {product.storyMacroHeadline}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-orange-50/90">
                {product.storyMacroCopy}
              </p>
            </motion.div>

            {/* Beat 4A: Two or three drops. Smooth them in. (00:06) */}
            <motion.div
              style={{ opacity: applyCopyOpacity }}
              className="absolute inset-0 flex flex-col justify-center space-y-3 text-stone-900"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B83B00]">
                Morning & Evening Ritual
              </p>
              <h2 className="font-display text-4xl font-semibold leading-[1.04] sm:text-5xl [text-wrap:balance]">
                {product.storyApplyHeadline}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-stone-700">
                Keep scrolling to glide the stabilized Vitamin C complex across hyperpigmentation.
              </p>
            </motion.div>

            {/* Beat 4B: Spots fade. Tone evens out. (00:08) */}
            <motion.div
              style={{ opacity: resultCopyOpacity }}
              className="pointer-events-auto absolute inset-0 flex flex-col justify-center space-y-4 text-stone-900"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B83B00]">
                14-Day Clinical Radiance
              </p>
              <h2 className="font-display text-4xl font-semibold leading-[1.04] sm:text-5xl [text-wrap:balance]">
                {product.storyResultHeadline}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-stone-700">
                {product.storyResultCopy}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#E84A00] px-6 py-3 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#C83D00] whitespace-nowrap shrink-0"
                >
                  Buy Now · {product.currency}
                  {activePrice}
                </button>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right-edge minimal scroll chapter rail */}
        <div
          aria-label="Story chapters"
          className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
        >
          {chapters.map((ch, idx) => {
            const isCurrent = activeChapter === idx;
            const darkSurface = activeChapter >= 3;
            return (
              <button
                key={ch.label}
                type="button"
                onClick={() => scrollToFraction(ch.fraction)}
                className="group flex cursor-pointer items-center gap-2.5 py-0.5 text-right"
              >
                <span
                  className={`text-[11px] font-medium transition-opacity ${
                    isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-80'
                  } ${darkSurface ? 'text-stone-800' : 'text-white'}`}
                >
                  {ch.label}
                </span>
                <span
                  className={`block h-1.5 rounded-full transition-all ${
                    isCurrent ? 'w-6' : 'w-2.5 opacity-50 group-hover:opacity-90'
                  } ${darkSurface ? 'bg-stone-900' : 'bg-white'}`}
                />
              </button>
            );
          })}
        </div>

        {/* Clean studio alabaster wipe into #shop (Frame 00:10) */}
        <motion.div
          style={{ opacity: studioWipeOpacity }}
          className="pointer-events-none absolute inset-0 z-25 bg-[#F6F4F0]"
        />
      </div>
    </section>
  );
};
