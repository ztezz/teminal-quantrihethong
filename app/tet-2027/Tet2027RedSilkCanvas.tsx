"use client";

import { useEffect, useRef } from "react";

interface Tet2027RedSilkCanvasProps {
  active: boolean;
  animated: boolean;
  className?: string;
}

interface LeftRibbonConfig {
  left: number;
  top: number;
  widthScale: number;
  heightScale: number;
  opacity: number;
  blend: GlobalCompositeOperation;
  ampX: number;
  ampX2: number;
  speed: number;
  freq: number;
  phase: number;
  billowScale: number;
}

interface RightRibbonConfig {
  left: number;
  top: number;
  widthScale: number;
  heightScale: number;
  opacity: number;
  blend: GlobalCompositeOperation;
  ampY: number;
  ampY2: number;
  speed: number;
  freq: number;
  phase: number;
  billowScale: number;
}

interface GoldSparkMote {
  branch: "left" | "right";
  u: number;
  speedU: number;
  spread: number;
  phase: number;
  size: number;
  twinkleSpeed: number;
}

const RED_SILK_LEFT_SRC = "/festive/tet/v2/red-silk-left.webp";
const RED_SILK_RIGHT_SRC = "/festive/tet/v2/red-silk-right.webp";

// Left S-curved crimson-gold silk ribbon: primary rich satin pass + luminous trailing screen veil
const LEFT_RIBBON_LAYERS: LeftRibbonConfig[] = [
  {
    left: -0.055,
    top: 0.16,
    widthScale: 0.35,
    heightScale: 0.72,
    opacity: 0.96,
    blend: "source-over",
    ampX: 0.018,
    ampX2: 0.007,
    speed: 1.15,
    freq: 5.0,
    phase: 0.0,
    billowScale: 0.045,
  },
  {
    left: -0.068,
    top: 0.178,
    widthScale: 0.34,
    heightScale: 0.70,
    opacity: 0.22,
    blend: "screen",
    ampX: 0.023,
    ampX2: 0.009,
    speed: 0.88,
    freq: 4.4,
    phase: 2.2,
    billowScale: 0.056,
  },
];

// Right sweeping crimson-gold silk ribbon: billowing across lower-right flank
const RIGHT_RIBBON_LAYERS: RightRibbonConfig[] = [
  {
    left: 0.50,
    top: 0.45,
    widthScale: 0.54,
    heightScale: 0.50,
    opacity: 0.96,
    blend: "source-over",
    ampY: 0.021,
    ampY2: 0.0085,
    speed: 1.18,
    freq: 5.2,
    phase: 0.5,
    billowScale: 0.048,
  },
  {
    left: 0.515,
    top: 0.475,
    widthScale: 0.525,
    heightScale: 0.48,
    opacity: 0.22,
    blend: "screen",
    ampY: 0.026,
    ampY2: 0.011,
    speed: 0.9,
    freq: 4.6,
    phase: 2.6,
    billowScale: 0.058,
  },
];

function createGoldMotes(perBranchCount: number): GoldSparkMote[] {
  const motes: GoldSparkMote[] = [];
  const total = perBranchCount * 2;
  for (let i = 0; i < total; i++) {
    const s1 = Math.sin(i * 131.7 + 293.3) * 43758.5453;
    const f1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 277.3 + 179.9) * 43758.5453;
    const f2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 433.1 + 89.7) * 43758.5453;
    const f3 = s3 - Math.floor(s3);
    motes.push({
      branch: i < perBranchCount ? "left" : "right",
      u: f1,
      speedU: 0.018 + f2 * 0.024,
      spread: (f3 - 0.5) * 0.11,
      phase: f1 * Math.PI * 2,
      size: 1.2 + f2 * 2.1,
      twinkleSpeed: 2.1 + f3 * 2.8,
    });
  }
  return motes;
}

function isImageReady(img: HTMLImageElement | null): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

export function Tet2027RedSilkCanvas({
  active,
  animated,
  className,
}: Tet2027RedSilkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftImgRef = useRef<HTMLImageElement | null>(null);
  const rightImgRef = useRef<HTMLImageElement | null>(null);
  const motesRef = useRef<GoldSparkMote[] | null>(null);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!active) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    if (!motesRef.current) {
      motesRef.current = createGoldMotes(20);
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let disposed = false;
    let rafId = 0;
    let loopRunning = false;

    const drawLeftSilk = (
      img: HTMLImageElement,
      cfg: LeftRibbonConfig,
      t: number,
    ) => {
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      if (imgW <= 0 || imgH <= 0) return;

      const baseLeft = width * cfg.left;
      const baseTop = height * cfg.top;
      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;
      // Keep center countdown card & vinyl player completely unobstructed
      const maxRight = width * 0.375;

      const slices = height < 640 ? 88 : 152;
      const srcSliceH = imgH / slices;
      const dstSliceH = drawH / slices;

      ctx.save();
      ctx.globalCompositeOperation = cfg.blend;
      ctx.globalAlpha = cfg.opacity;

      for (let i = 0; i < slices; i++) {
        const v = i / slices;
        const envelope = 0.32 + 0.68 * Math.sin(v * Math.PI);
        const wave1 = Math.sin(v * cfg.freq - t * cfg.speed + cfg.phase);
        const wave2 = Math.sin(v * (cfg.freq * 1.95) - t * (cfg.speed * 1.48) + cfg.phase * 1.4);
        const offsetX =
          (wave1 * cfg.ampX + wave2 * cfg.ampX2) * width * envelope;
        const billow =
          1 + Math.sin(v * cfg.freq * 0.85 - t * cfg.speed * 0.92 + cfg.phase) * cfg.billowScale;

        const sliceW = drawW * billow;
        const rawX = baseLeft + offsetX;
        const clampedX = Math.min(rawX, maxRight - sliceW);
        const sy = i * srcSliceH;
        const dy = baseTop + i * dstSliceH;

        ctx.drawImage(
          img,
          0,
          sy,
          imgW,
          srcSliceH + 0.75,
          clampedX,
          dy,
          sliceW,
          dstSliceH + 0.9,
        );
      }

      ctx.restore();
    };

    const drawRightSilk = (
      img: HTMLImageElement,
      cfg: RightRibbonConfig,
      t: number,
    ) => {
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      if (imgW <= 0 || imgH <= 0) return;

      const baseLeft = width * cfg.left;
      const baseTop = height * cfg.top;
      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;

      const slices = width < 768 ? 88 : 152;
      const srcSliceW = imgW / slices;
      const dstSliceW = drawW / slices;

      ctx.save();
      ctx.globalCompositeOperation = cfg.blend;
      ctx.globalAlpha = cfg.opacity;

      for (let i = 0; i < slices; i++) {
        const u = i / slices;
        const leftTaper = Math.min(1, 0.24 + u * 2.1);
        const wave1 = Math.sin(u * cfg.freq - t * cfg.speed + cfg.phase);
        const wave2 = Math.sin(u * (cfg.freq * 1.9) - t * (cfg.speed * 1.45) + cfg.phase * 1.35);
        const offsetY =
          (wave1 * cfg.ampY + wave2 * cfg.ampY2) * height * leftTaper;
        const billow =
          1 + Math.sin(u * cfg.freq * 0.88 - t * cfg.speed * 0.9 + cfg.phase) * cfg.billowScale;

        const sliceH = drawH * billow;
        const sx = i * srcSliceW;
        const dx = baseLeft + i * dstSliceW;
        const dy = baseTop + offsetY - (sliceH - drawH) * 0.5;

        ctx.drawImage(
          img,
          sx,
          0,
          srcSliceW + 0.75,
          imgH,
          dx,
          dy,
          dstSliceW + 0.9,
          sliceH,
        );
      }

      ctx.restore();
    };

    const drawGoldMotes = (t: number) => {
      const motes = motesRef.current;
      if (!motes) return;

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const progress = (m.u + t * m.speedU) % 1;
        const fade = Math.sin(progress * Math.PI);
        const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * m.twinkleSpeed + m.phase));
        const alpha = fade * twinkle * 0.82;
        if (alpha <= 0.03) continue;

        let mx = 0;
        let my = 0;

        if (m.branch === "left") {
          const baseX = width * (0.04 + progress * 0.21);
          const swayX = Math.sin(progress * 5.0 - t * 1.15 + m.phase) * width * 0.025;
          mx = Math.min(width * 0.35, baseX + swayX + m.spread * width * 0.4);
          my = height * (0.20 + progress * 0.66) + Math.cos(t * 0.9 + m.phase) * 8;
        } else {
          mx = width * (0.56 + progress * 0.42);
          const curveY = height * (0.58 + Math.sin(progress * Math.PI * 1.4) * 0.14);
          const waveY = Math.sin(progress * 5.2 - t * 1.18 + m.phase) * height * 0.028;
          my = curveY + waveY + m.spread * height * 0.48;
        }

        const radius = m.size * (0.85 + 0.35 * twinkle);
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, radius * 3.8);
        grad.addColorStop(0, `rgba(255, 250, 214, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.38, `rgba(253, 214, 96, ${(alpha * 0.58).toFixed(3)})`);
        grad.addColorStop(1, "rgba(245, 158, 11, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, radius * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const renderFrame = (t: number) => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      const leftImg = leftImgRef.current;
      if (isImageReady(leftImg)) {
        // Draw back luminous veil first, then primary crimson ribbon on top
        drawLeftSilk(leftImg, LEFT_RIBBON_LAYERS[1], t);
        drawLeftSilk(leftImg, LEFT_RIBBON_LAYERS[0], t);
      }

      const rightImg = rightImgRef.current;
      if (isImageReady(rightImg)) {
        drawRightSilk(rightImg, RIGHT_RIBBON_LAYERS[1], t);
        drawRightSilk(rightImg, RIGHT_RIBBON_LAYERS[0], t);
      }

      drawGoldMotes(t);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame(timeRef.current);
    };

    const ensureImageLoaded = (
      ref: React.MutableRefObject<HTMLImageElement | null>,
      src: string,
    ) => {
      if (ref.current) {
        if (isImageReady(ref.current)) {
          renderFrame(timeRef.current);
        }
        return;
      }
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!disposed) {
          renderFrame(timeRef.current);
        }
      };
      img.src = src;
      ref.current = img;
    };

    ensureImageLoaded(leftImgRef, RED_SILK_LEFT_SRC);
    ensureImageLoaded(rightImgRef, RED_SILK_RIGHT_SRC);
    resize();

    const shouldRunLoop = animated && !reducedMotion;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      if (disposed || !loopRunning) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      timeRef.current += dt;
      renderFrame(timeRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!shouldRunLoop || loopRunning || document.hidden) return;
      loopRunning = true;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (!loopRunning) return;
      loopRunning = false;
      window.cancelAnimationFrame(rafId);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (shouldRunLoop) {
      startLoop();
    } else {
      renderFrame(timeRef.current);
    }

    return () => {
      disposed = true;
      stopLoop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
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
