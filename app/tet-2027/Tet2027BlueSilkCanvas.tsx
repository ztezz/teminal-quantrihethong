"use client";

import { useEffect, useRef } from "react";

interface Tet2027BlueSilkCanvasProps {
  active: boolean;
  animated: boolean;
  className?: string;
}

interface SilkLayerConfig {
  /** Vertical center position (fraction of viewport height) */
  yCenter: number;
  /** Horizontal span multiplier relative to viewport width */
  widthScale: number;
  /** Height span multiplier relative to viewport height */
  heightScale: number;
  /** Horizontal offset (fraction of viewport width) */
  xOffset: number;
  /** Overall opacity */
  opacity: number;
  /** Primary wave amplitude (fraction of viewport height) */
  ampY: number;
  /** Secondary ripple amplitude */
  ampY2: number;
  /** Traveling wave speed (rad/sec) */
  speed: number;
  /** Spatial frequency across the ribbon */
  freq: number;
  /** Initial phase offset */
  phase: number;
  /** Subtle vertical cloth stretch/billow */
  billowScale: number;
}

interface GoldMote {
  u: number;
  speedU: number;
  yJitter: number;
  phase: number;
  size: number;
  twinkleSpeed: number;
}

const SILK_LAYERS: SilkLayerConfig[] = [
  // 1. Primary full-bleed luminous golden organza silk ribbon matching mau_xanh.png
  {
    yCenter: 0.56,
    widthScale: 1.06,
    heightScale: 0.96,
    xOffset: -0.03,
    opacity: 0.96,
    ampY: 0.022,
    ampY2: 0.009,
    speed: 1.08,
    freq: 5.4,
    phase: 0.0,
    billowScale: 0.048,
  },
  // 2. Soft echoing sheer golden silk shimmer slightly offset for layered ethereal depth
  {
    yCenter: 0.61,
    widthScale: 1.08,
    heightScale: 0.92,
    xOffset: -0.04,
    opacity: 0.34,
    ampY: 0.028,
    ampY2: 0.012,
    speed: 0.82,
    freq: 4.8,
    phase: 2.3,
    billowScale: 0.06,
  },
];

function createMotes(count: number): GoldMote[] {
  const motes: GoldMote[] = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const f1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const f2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 419.2 + 97.1) * 43758.5453;
    const f3 = s3 - Math.floor(s3);
    motes.push({
      u: f1,
      speedU: 0.014 + f2 * 0.02,
      yJitter: (f3 - 0.5) * 0.12,
      phase: f1 * Math.PI * 2,
      size: 1.0 + f2 * 1.9,
      twinkleSpeed: 1.9 + f3 * 2.5,
    });
  }
  return motes;
}

export function Tet2027BlueSilkCanvas({
  active,
  animated,
  className,
}: Tet2027BlueSilkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const motesRef = useRef<GoldMote[] | null>(null);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!motesRef.current) {
      motesRef.current = createMotes(30);
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let disposed = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const drawWarpedSilk = (
      img: HTMLImageElement,
      cfg: SilkLayerConfig,
      t: number,
    ) => {
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      if (imgW <= 0 || imgH <= 0) return;

      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;
      const baseLeft = width * cfg.xOffset;
      const baseTop = height * cfg.yCenter - drawH * 0.5;

      // High-resolution vertical slices for butter-smooth liquid-silk wave deformation
      const slices = width < 640 ? 96 : 168;
      const srcSliceW = imgW / slices;
      const dstSliceW = drawW / slices;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = cfg.opacity;

      for (let i = 0; i < slices; i++) {
        const u = i / slices;
        const sx = i * srcSliceW;

        // Traveling multi-harmonic wave rippling gracefully along the organza silk
        const wave1 = Math.sin(u * cfg.freq - t * cfg.speed + cfg.phase) * cfg.ampY * height;
        const wave2 =
          Math.sin(u * (cfg.freq * 1.9) - t * (cfg.speed * 1.45) + cfg.phase * 1.6) *
          cfg.ampY2 *
          height;
        const dy = wave1 + wave2;

        // Subtle cloth billowing modulation
        const billow =
          1 +
          Math.sin(u * (cfg.freq * 1.15) - t * (cfg.speed * 0.85) + cfg.phase + 0.7) *
            cfg.billowScale;
        const sliceH = drawH * billow;
        const yTop = baseTop + dy - (sliceH - drawH) * 0.5;

        const dx = baseLeft + i * dstSliceW;
        ctx.drawImage(
          img,
          sx,
          0,
          srcSliceW,
          imgH,
          dx,
          yTop,
          dstSliceW + 0.85,
          sliceH,
        );
      }

      ctx.restore();
    };

    const drawMotes = (t: number, dt: number) => {
      const motes = motesRef.current;
      if (!motes) return;

      const mainCfg = SILK_LAYERS[0];
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (animated && !reducedMotion) {
          m.u = (m.u + m.speedU * dt) % 1;
        }
        // Approximate centerline following the S-curve of blue-silk-ribbon.webp
        const curveY =
          0.34 +
          0.42 * Math.sin(m.u * Math.PI * 0.82) +
          0.08 * Math.sin(m.u * Math.PI * 2.1);
        const waveY =
          Math.sin(m.u * mainCfg.freq - t * mainCfg.speed) * mainCfg.ampY;
        const floatY = Math.sin(t * 1.1 + m.phase) * 0.012;

        const x = m.u * width;
        const y = (curveY + waveY + m.yJitter + floatY) * height;
        const edgeFade = Math.sin(m.u * Math.PI);
        const twinkle =
          0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * m.twinkleSpeed + m.phase));
        const alpha = edgeFade * twinkle * 0.85;
        if (alpha <= 0.04) continue;

        const rGlow = m.size * 3.0;
        const g = ctx.createRadialGradient(x, y, 0, x, y, rGlow);
        g.addColorStop(0, `rgba(255, 250, 224, ${alpha.toFixed(3)})`);
        g.addColorStop(0.45, `rgba(252, 211, 77, ${(alpha * 0.45).toFixed(3)})`);
        g.addColorStop(1, "rgba(252, 211, 77, 0)");

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rGlow, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const renderFrame = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      const img = imgRef.current;
      if (!img || !img.complete || img.naturalWidth === 0) return;

      const t = timeRef.current;
      for (let i = 0; i < SILK_LAYERS.length; i++) {
        drawWarpedSilk(img, SILK_LAYERS[i], t);
      }
      drawMotes(t, dt);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const startLoop = () => {
      if (disposed) return;
      renderFrame(0);
      if (!animated || reducedMotion) return;

      lastTs = performance.now();
      const loop = (ts: number) => {
        if (disposed) return;
        if (document.hidden) {
          lastTs = ts;
          rafId = window.requestAnimationFrame(loop);
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;
        timeRef.current += dt;
        renderFrame(dt);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    };

    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      startLoop();
    } else {
      const img = new window.Image();
      img.decoding = "async";
      img.src = "/festive/tet/v2/blue-silk-ribbon.webp";
      img.onload = () => {
        imgRef.current = img;
        startLoop();
      };
      imgRef.current = img;
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, animated]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
    />
  );
}
