"use client";

import { useEffect, useRef } from "react";

interface Tet2027BlueSilkCanvasProps {
  active: boolean;
  animated: boolean;
  className?: string;
}

interface LeftSilkLayerConfig {
  /** Left anchor (fraction of viewport width) */
  left: number;
  /** Top anchor (fraction of viewport height) */
  top: number;
  /** Width span (fraction of viewport width) */
  widthScale: number;
  /** Height span (fraction of viewport height) */
  heightScale: number;
  /** Overall opacity */
  opacity: number;
  /** Primary horizontal S-wave amplitude (fraction of viewport width) */
  ampX: number;
  /** Secondary horizontal ripple amplitude (fraction of viewport width) */
  ampX2: number;
  /** Traveling wave speed (rad/sec) */
  speed: number;
  /** Spatial frequency vertically along the ribbon */
  freq: number;
  /** Initial phase offset */
  phase: number;
  /** Subtle horizontal cloth billow */
  billowScale: number;
}

interface RightSilkLayerConfig {
  /** Left anchor (fraction of viewport width) */
  left: number;
  /** Top anchor (fraction of viewport height) */
  top: number;
  /** Width span (fraction of viewport width) */
  widthScale: number;
  /** Height span (fraction of viewport height) */
  heightScale: number;
  /** Overall opacity */
  opacity: number;
  /** Primary vertical wave amplitude (fraction of viewport height) */
  ampY: number;
  /** Secondary vertical ripple amplitude (fraction of viewport height) */
  ampY2: number;
  /** Traveling wave speed (rad/sec) */
  speed: number;
  /** Spatial frequency horizontally along the ribbon */
  freq: number;
  /** Initial phase offset */
  phase: number;
  /** Subtle vertical cloth billow */
  billowScale: number;
}

interface GoldMote {
  branch: "left" | "right";
  u: number;
  speedU: number;
  spread: number;
  phase: number;
  size: number;
  twinkleSpeed: number;
}

const LEFT_SILK_SRC = "/festive/tet/v2/blue-silk-left.webp";
const RIGHT_SILK_SRC = "/festive/tet/v2/blue-silk-right.webp";

// Left mountain-flank silk ribbon: horizontal slices waving in a soft S-curve without entering center
const LEFT_SILK_LAYERS: LeftSilkLayerConfig[] = [
  {
    left: -0.02,
    top: 0.34,
    widthScale: 0.4,
    heightScale: 0.68,
    opacity: 0.96,
    ampX: 0.014,
    ampX2: 0.006,
    speed: 1.04,
    freq: 5.2,
    phase: 0.0,
    billowScale: 0.036,
  },
  {
    left: -0.032,
    top: 0.355,
    widthScale: 0.39,
    heightScale: 0.665,
    opacity: 0.28,
    ampX: 0.017,
    ampX2: 0.007,
    speed: 0.8,
    freq: 4.6,
    phase: 2.1,
    billowScale: 0.044,
  },
];

// Bottom-right silk ribbon curving under the navy fans: vertical slices waving smoothly at 60fps
const RIGHT_SILK_LAYERS: RightSilkLayerConfig[] = [
  {
    left: 0.46,
    top: 0.54,
    widthScale: 0.56,
    heightScale: 0.48,
    opacity: 0.96,
    ampY: 0.018,
    ampY2: 0.007,
    speed: 1.08,
    freq: 5.4,
    phase: 0.4,
    billowScale: 0.042,
  },
  {
    left: 0.47,
    top: 0.565,
    widthScale: 0.55,
    heightScale: 0.46,
    opacity: 0.28,
    ampY: 0.022,
    ampY2: 0.009,
    speed: 0.84,
    freq: 4.8,
    phase: 2.5,
    billowScale: 0.05,
  },
];

function createMotes(perBranchCount: number): GoldMote[] {
  const motes: GoldMote[] = [];
  const total = perBranchCount * 2;
  for (let i = 0; i < total; i++) {
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const f1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const f2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 419.2 + 97.1) * 43758.5453;
    const f3 = s3 - Math.floor(s3);
    motes.push({
      branch: i < perBranchCount ? "left" : "right",
      u: f1,
      speedU: 0.016 + f2 * 0.022,
      spread: (f3 - 0.5) * 0.095,
      phase: f1 * Math.PI * 2,
      size: 1.0 + f2 * 1.8,
      twinkleSpeed: 1.9 + f3 * 2.5,
    });
  }
  return motes;
}

function isImageReady(img: HTMLImageElement | null): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

export function Tet2027BlueSilkCanvas({
  active,
  animated,
  className,
}: Tet2027BlueSilkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftImgRef = useRef<HTMLImageElement | null>(null);
  const rightImgRef = useRef<HTMLImageElement | null>(null);
  const motesRef = useRef<GoldMote[] | null>(null);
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
      motesRef.current = createMotes(16);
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
      cfg: LeftSilkLayerConfig,
      t: number,
    ) => {
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      if (imgW <= 0 || imgH <= 0) return;

      const baseLeft = width * cfg.left;
      const baseTop = height * cfg.top;
      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;
      // Hard right boundary so the left silk never encroaches on the center clock/player
      const maxRight = width * 0.4;

      const targetSlicePx = height < 640 ? 4 : 2.8;
      const slices = Math.min(260, Math.max(96, Math.ceil(drawH / targetSlicePx)));
      const srcSliceH = imgH / slices;
      const dstSliceH = drawH / slices;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = cfg.opacity;

      for (let i = 0; i < slices; i++) {
        const v = (i + 0.5) / slices;
        const sy = i * srcSliceH;
        const sh = Math.min(imgH - sy, srcSliceH);

        // Smooth vertical envelope so the top & bottom anchors stay tucked neatly
        const envelope = 0.35 + 0.65 * Math.sin(v * Math.PI);
        const wave1 =
          Math.sin(v * cfg.freq - t * cfg.speed + cfg.phase) *
          cfg.ampX *
          width *
          envelope;
        const wave2 =
          Math.sin(v * (cfg.freq * 1.85) - t * (cfg.speed * 1.4) + cfg.phase * 1.5) *
          cfg.ampX2 *
          width *
          envelope;

        const billow =
          1 +
          Math.sin(v * (cfg.freq * 1.15) - t * (cfg.speed * 0.85) + cfg.phase + 0.6) *
            cfg.billowScale;
        const sliceW = drawW * billow;

        // Anchor expansion slightly toward the left edge and clamp right extent
        const rawDx = baseLeft + wave1 + wave2 - (sliceW - drawW) * 0.3;
        const dx = Math.min(rawDx, maxRight - sliceW);
        const dy = baseTop + i * dstSliceH;

        ctx.drawImage(
          img,
          0,
          sy,
          imgW,
          sh,
          dx,
          dy,
          sliceW,
          dstSliceH + (i < slices - 1 ? 0.6 : 0),
        );
      }

      ctx.restore();
    };

    const drawRightSilk = (
      img: HTMLImageElement,
      cfg: RightSilkLayerConfig,
      t: number,
    ) => {
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      if (imgW <= 0 || imgH <= 0) return;

      const baseLeft = width * cfg.left;
      const baseTop = height * cfg.top;
      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;

      const targetSlicePx = width < 640 ? 4 : 3.2;
      const slices = Math.min(280, Math.max(96, Math.ceil(drawW / targetSlicePx)));
      const srcSliceW = imgW / slices;
      const dstSliceW = drawW / slices;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = cfg.opacity;

      for (let i = 0; i < slices; i++) {
        const u = (i + 0.5) / slices;
        const sx = i * srcSliceW;
        const sw = Math.min(imgW - sx, srcSliceW);

        // Taper near the left tip (u -> 0) so the silk stays low under the navy fans
        const leftTaper = Math.min(1, 0.25 + u * 2.2);
        const wave1 =
          Math.sin(u * cfg.freq - t * cfg.speed + cfg.phase) *
          cfg.ampY *
          height *
          leftTaper;
        const wave2 =
          Math.sin(u * (cfg.freq * 1.9) - t * (cfg.speed * 1.45) + cfg.phase * 1.6) *
          cfg.ampY2 *
          height *
          leftTaper;
        const dy = wave1 + wave2;

        const billow =
          1 +
          Math.sin(u * (cfg.freq * 1.15) - t * (cfg.speed * 0.85) + cfg.phase + 0.7) *
            cfg.billowScale;
        const sliceH = drawH * billow;
        const yTop = baseTop + dy - (sliceH - drawH) * 0.35;
        const dx = baseLeft + i * dstSliceW;

        ctx.drawImage(
          img,
          sx,
          0,
          sw,
          imgH,
          dx,
          yTop,
          dstSliceW + (i < slices - 1 ? 0.6 : 0),
          sliceH,
        );
      }

      ctx.restore();
    };

    const drawMotes = (t: number, dt: number) => {
      const motes = motesRef.current;
      if (!motes) return;

      const leftMain = LEFT_SILK_LAYERS[0];
      const rightMain = RIGHT_SILK_LAYERS[0];

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (animated && !reducedMotion) {
          m.u = (m.u + m.speedU * dt) % 1;
        }

        let x = 0;
        let y = 0;

        if (m.branch === "left") {
          const v = m.u;
          const curveX =
            0.15 +
            0.075 * Math.sin(v * Math.PI * 1.45 - 0.25) +
            0.025 * Math.cos(v * Math.PI * 2.4);
          const waveX =
            Math.sin(v * leftMain.freq - t * leftMain.speed) * leftMain.ampX;
          const floatX = Math.sin(t * 1.05 + m.phase) * 0.008;

          const normX = Math.max(
            0.015,
            Math.min(0.34, curveX + waveX + m.spread * 0.65 + floatX),
          );
          const normY = 0.36 + v * 0.61;
          x = normX * width;
          y = normY * height;
        } else {
          const u = m.u;
          const curveY =
            0.79 -
            0.075 * Math.sin(u * Math.PI * 1.15) +
            0.035 * Math.sin(u * Math.PI * 2.3);
          const waveY =
            Math.sin(u * rightMain.freq - t * rightMain.speed + rightMain.phase) *
            rightMain.ampY;
          const floatY = Math.sin(t * 1.1 + m.phase) * 0.01;

          const normX = 0.48 + u * 0.5;
          const normY = Math.max(
            0.58,
            Math.min(0.975, curveY + waveY + m.spread * 0.7 + floatY),
          );
          x = normX * width;
          y = normY * height;
        }

        const edgeFade = Math.sin(m.u * Math.PI);
        const twinkle =
          0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * m.twinkleSpeed + m.phase));
        const alpha = edgeFade * twinkle * 0.82;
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

      const leftImg = leftImgRef.current;
      const rightImg = rightImgRef.current;
      const hasLeft = isImageReady(leftImg);
      const hasRight = isImageReady(rightImg);
      if (!hasLeft && !hasRight) return;

      const t = timeRef.current;

      if (hasLeft) {
        for (let i = 0; i < LEFT_SILK_LAYERS.length; i++) {
          drawLeftSilk(leftImg, LEFT_SILK_LAYERS[i], t);
        }
      }

      if (hasRight) {
        for (let i = 0; i < RIGHT_SILK_LAYERS.length; i++) {
          drawRightSilk(rightImg, RIGHT_SILK_LAYERS[i], t);
        }
      }

      drawMotes(t, dt);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!animated || reducedMotion) {
        renderFrame(0);
      }
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    let lastTs = performance.now();

    const startOrRefresh = () => {
      if (disposed) return;
      if (!animated || reducedMotion) {
        renderFrame(0);
        return;
      }
      if (loopRunning) return;

      loopRunning = true;
      renderFrame(0);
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

    const ensureImage = (
      ref: { current: HTMLImageElement | null },
      src: string,
    ) => {
      if (isImageReady(ref.current)) {
        startOrRefresh();
        return;
      }
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
      img.onload = () => {
        ref.current = img;
        startOrRefresh();
      };
      ref.current = img;
    };

    ensureImage(leftImgRef, LEFT_SILK_SRC);
    ensureImage(rightImgRef, RIGHT_SILK_SRC);

    return () => {
      disposed = true;
      loopRunning = false;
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
