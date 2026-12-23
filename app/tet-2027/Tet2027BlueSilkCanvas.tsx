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

interface RibbonSpine {
  samples: number;
  /** Brightness-weighted normalized center coordinate (0..1) along cross-axis */
  center: Float32Array;
  /** Normalized half-width (0..0.45) of luminous silk at each sample */
  halfSpread: Float32Array;
  /** Normalized luminance weight (0..1) so particles fade where silk is sparse */
  weight: Float32Array;
}

type ParticleKind = "dust" | "streak" | "glint";

interface SilkStreamParticle {
  branch: "left" | "right";
  kind: ParticleKind;
  /** Progress along the silk ribbon (0..1) */
  u: number;
  /** Travel speed along the ribbon (units/sec) */
  speedU: number;
  /** Lateral offset across the ribbon width (-1..1) */
  lateral: number;
  /** Gentle lateral drift frequency */
  swayFreq: number;
  /** Initial phase offset */
  phase: number;
  /** Base radius in CSS pixels */
  size: number;
  /** Trail length in normalized ribbon progress (used for "streak") */
  trailLen: number;
  /** Twinkle speed (rad/sec) */
  twinkleSpeed: number;
  /** Warm gold vs champagne-ivory hue variant (0..1) */
  hueMix: number;
}

const LEFT_SILK_SRC = "/festive/tet/v2/blue-silk-left.webp";
const RIGHT_SILK_SRC = "/festive/tet/v2/blue-silk-right.webp";
const SPINE_SAMPLES = 72;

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

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function createFallbackSpine(branch: "left" | "right"): RibbonSpine {
  const center = new Float32Array(SPINE_SAMPLES);
  const halfSpread = new Float32Array(SPINE_SAMPLES);
  const weight = new Float32Array(SPINE_SAMPLES);
  for (let i = 0; i < SPINE_SAMPLES; i++) {
    const t = i / (SPINE_SAMPLES - 1);
    if (branch === "left") {
      center[i] = 0.44 + 0.16 * Math.sin(t * Math.PI * 1.45 - 0.25);
      halfSpread[i] = 0.18;
    } else {
      center[i] = 0.54 - 0.16 * Math.sin(t * Math.PI * 1.15);
      halfSpread[i] = 0.19;
    }
    weight[i] = 0.85;
  }
  return { samples: SPINE_SAMPLES, center, halfSpread, weight };
}

/**
 * Samples the real luminous gold pixels of a silk ribbon texture so the flowing
 * particle stream hugs the actual silk folds and curves accurately.
 */
function extractRibbonSpine(
  img: HTMLImageElement,
  orientation: "vertical" | "horizontal",
): RibbonSpine {
  const fallback = createFallbackSpine(orientation === "vertical" ? "left" : "right");
  if (typeof document === "undefined") return fallback;

  try {
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = SPINE_SAMPLES;
    sampleCanvas.height = SPINE_SAMPLES;
    const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!sctx) return fallback;

    sctx.clearRect(0, 0, SPINE_SAMPLES, SPINE_SAMPLES);
    sctx.drawImage(img, 0, 0, SPINE_SAMPLES, SPINE_SAMPLES);
    const { data } = sctx.getImageData(0, 0, SPINE_SAMPLES, SPINE_SAMPLES);

    const center = new Float32Array(SPINE_SAMPLES);
    const halfSpread = new Float32Array(SPINE_SAMPLES);
    const weight = new Float32Array(SPINE_SAMPLES);

    let lastValidCenter = 0.5;
    let lastValidSpread = 0.16;

    for (let i = 0; i < SPINE_SAMPLES; i++) {
      let sumW = 0;
      let sumPos = 0;
      let sumPos2 = 0;
      let maxLum = 0;

      for (let j = 0; j < SPINE_SAMPLES; j++) {
        const px = orientation === "vertical" ? j : i;
        const py = orientation === "vertical" ? i : j;
        const idx = (py * SPINE_SAMPLES + px) * 4;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;
        const a = data[idx + 3] / 255;
        const lum = Math.max(r, g, b) * a;
        if (lum > maxLum) maxLum = lum;
        if (lum > 0.14) {
          const w = (lum - 0.14) * (lum - 0.14);
          const pos = (j + 0.5) / SPINE_SAMPLES;
          sumW += w;
          sumPos += w * pos;
          sumPos2 += w * pos * pos;
        }
      }

      if (sumW > 0.002) {
        const mean = sumPos / sumW;
        const variance = Math.max(0.0012, sumPos2 / sumW - mean * mean);
        const std = Math.min(0.32, Math.max(0.06, Math.sqrt(variance) * 1.45));
        center[i] = mean;
        halfSpread[i] = std;
        weight[i] = Math.min(1, maxLum * 1.35);
        lastValidCenter = mean;
        lastValidSpread = std;
      } else {
        center[i] = lastValidCenter;
        halfSpread[i] = lastValidSpread;
        weight[i] = 0.18;
      }
    }

    // Light 3-tap smoothing pass so particles glide along a silky continuous path
    const smoothCenter = new Float32Array(SPINE_SAMPLES);
    const smoothSpread = new Float32Array(SPINE_SAMPLES);
    for (let i = 0; i < SPINE_SAMPLES; i++) {
      const prev = Math.max(0, i - 1);
      const next = Math.min(SPINE_SAMPLES - 1, i + 1);
      smoothCenter[i] = center[prev] * 0.25 + center[i] * 0.5 + center[next] * 0.25;
      smoothSpread[i] =
        halfSpread[prev] * 0.25 + halfSpread[i] * 0.5 + halfSpread[next] * 0.25;
    }

    return {
      samples: SPINE_SAMPLES,
      center: smoothCenter,
      halfSpread: smoothSpread,
      weight,
    };
  } catch {
    return fallback;
  }
}

function sampleSpine(spine: RibbonSpine, t: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (spine.samples - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(spine.samples - 1, i0 + 1);
  const frac = scaled - i0;
  const c = spine.center[i0] + (spine.center[i1] - spine.center[i0]) * frac;
  const s = spine.halfSpread[i0] + (spine.halfSpread[i1] - spine.halfSpread[i0]) * frac;
  const w = spine.weight[i0] + (spine.weight[i1] - spine.weight[i0]) * frac;
  return [c, s, w];
}

function createStreamParticles(): SilkStreamParticle[] {
  const particles: SilkStreamParticle[] = [];
  const branches: Array<"left" | "right"> = ["left", "right"];
  let seed = 1;

  for (const branch of branches) {
    // 1. Fine shimmering stardust stream (68 particles per ribbon)
    for (let i = 0; i < 68; i++) {
      const f1 = hash01(seed++);
      const f2 = hash01(seed++);
      const f3 = hash01(seed++);
      const f4 = hash01(seed++);
      particles.push({
        branch,
        kind: "dust",
        u: f1,
        speedU: 0.045 + f2 * 0.075,
        lateral: (f3 - 0.5) * 1.85,
        swayFreq: 1.1 + f4 * 1.8,
        phase: f2 * Math.PI * 2,
        size: 0.9 + f3 * 1.9,
        trailLen: 0,
        twinkleSpeed: 2.4 + f4 * 3.8,
        hueMix: f1,
      });
    }

    // 2. Flowing luminous golden comet-streaks (22 streaks per ribbon)
    for (let i = 0; i < 22; i++) {
      const f1 = hash01(seed++);
      const f2 = hash01(seed++);
      const f3 = hash01(seed++);
      const f4 = hash01(seed++);
      particles.push({
        branch,
        kind: "streak",
        u: f1,
        speedU: 0.11 + f2 * 0.11,
        lateral: (f3 - 0.5) * 1.45,
        swayFreq: 0.9 + f4 * 1.1,
        phase: f3 * Math.PI * 2,
        size: 1.2 + f2 * 1.4,
        trailLen: 0.042 + f4 * 0.048,
        twinkleSpeed: 1.8 + f1 * 2.2,
        hueMix: f2,
      });
    }

    // 3. Crisp 4-point celestial star glints riding the silk crests (12 glints per ribbon)
    for (let i = 0; i < 12; i++) {
      const f1 = hash01(seed++);
      const f2 = hash01(seed++);
      const f3 = hash01(seed++);
      const f4 = hash01(seed++);
      particles.push({
        branch,
        kind: "glint",
        u: f1,
        speedU: 0.032 + f2 * 0.042,
        lateral: (f3 - 0.5) * 1.35,
        swayFreq: 0.8 + f4 * 0.9,
        phase: f4 * Math.PI * 2,
        size: 2.2 + f2 * 2.4,
        trailLen: 0,
        twinkleSpeed: 2.6 + f3 * 2.4,
        hueMix: f3,
      });
    }
  }

  return particles;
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
  const leftSpineRef = useRef<RibbonSpine | null>(null);
  const rightSpineRef = useRef<RibbonSpine | null>(null);
  const particlesRef = useRef<SilkStreamParticle[] | null>(null);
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

    if (!particlesRef.current) {
      particlesRef.current = createStreamParticles();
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

    const evaluateLeftPoint = (
      v: number,
      lateral: number,
      t: number,
    ): [number, number, number] => {
      const cfg = LEFT_SILK_LAYERS[0];
      const spine = leftSpineRef.current ?? createFallbackSpine("left");
      const [centerNorm, spreadNorm, weight] = sampleSpine(spine, v);

      const baseLeft = width * cfg.left;
      const baseTop = height * cfg.top;
      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;
      const maxRight = width * 0.4;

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

      const rawDx = baseLeft + wave1 + wave2 - (sliceW - drawW) * 0.3;
      const dx = Math.min(rawDx, maxRight - sliceW);

      const normX = Math.max(0.05, Math.min(0.95, centerNorm + lateral * spreadNorm));
      const x = Math.min(maxRight - 4, dx + normX * sliceW);
      const y = baseTop + v * drawH;
      return [x, y, weight];
    };

    const evaluateRightPoint = (
      u: number,
      lateral: number,
      t: number,
    ): [number, number, number] => {
      const cfg = RIGHT_SILK_LAYERS[0];
      const spine = rightSpineRef.current ?? createFallbackSpine("right");
      const [centerNorm, spreadNorm, weight] = sampleSpine(spine, u);

      const baseLeft = width * cfg.left;
      const baseTop = height * cfg.top;
      const drawW = width * cfg.widthScale;
      const drawH = height * cfg.heightScale;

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

      const normY = Math.max(0.06, Math.min(0.94, centerNorm + lateral * spreadNorm));
      const x = baseLeft + u * drawW;
      const y = yTop + normY * sliceH;
      return [x, y, weight];
    };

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

    const drawParticleStream = (t: number, dt: number, hasLeft: boolean, hasRight: boolean) => {
      const particles = particlesRef.current;
      if (!particles) return;

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.lineCap = "round";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.branch === "left" && !hasLeft) continue;
        if (p.branch === "right" && !hasRight) continue;

        if (animated && !reducedMotion) {
          p.u = (p.u + p.speedU * dt) % 1;
        }

        const lateralNow =
          p.lateral + Math.sin(t * p.swayFreq + p.phase) * 0.22;

        const evalPt = p.branch === "left" ? evaluateLeftPoint : evaluateRightPoint;
        const [x, y, spineW] = evalPt(p.u, lateralNow, t);

        const edgeFade = Math.sin(p.u * Math.PI);
        const twinkle =
          0.32 + 0.68 * (0.5 + 0.5 * Math.sin(t * p.twinkleSpeed + p.phase));
        const baseAlpha = edgeFade * spineW * twinkle;
        if (baseAlpha <= 0.04) continue;

        if (p.kind === "streak") {
          // Luminous comet-streak gliding along the silk contour
          const tailU = Math.max(0.005, p.u - p.trailLen);
          const midU = (p.u + tailU) * 0.5;
          const [mx, my] = evalPt(midU, lateralNow, t);
          const [tx, ty] = evalPt(tailU, lateralNow, t);

          const streakAlpha = Math.min(0.92, baseAlpha * 0.92);
          const grad = ctx.createLinearGradient(tx, ty, x, y);
          grad.addColorStop(0, "rgba(251, 191, 36, 0)");
          grad.addColorStop(
            0.55,
            `rgba(253, 224, 128, ${(streakAlpha * 0.55).toFixed(3)})`,
          );
          grad.addColorStop(
            1,
            `rgba(255, 252, 232, ${streakAlpha.toFixed(3)})`,
          );

          ctx.strokeStyle = grad;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(mx, my, x, y);
          ctx.stroke();

          // Bright glowing head dot
          const headR = p.size * 2.4;
          const hg = ctx.createRadialGradient(x, y, 0, x, y, headR);
          hg.addColorStop(0, `rgba(255, 253, 240, ${streakAlpha.toFixed(3)})`);
          hg.addColorStop(0.45, `rgba(252, 211, 77, ${(streakAlpha * 0.48).toFixed(3)})`);
          hg.addColorStop(1, "rgba(252, 211, 77, 0)");
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(x, y, headR, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "glint") {
          // Crisp 4-point celestial star glint on the silk crest
          const flare = Math.pow(0.5 + 0.5 * Math.sin(t * p.twinkleSpeed + p.phase), 2.2);
          const alpha = Math.min(0.95, edgeFade * spineW * (0.28 + 0.72 * flare));
          if (alpha <= 0.06) continue;

          const arm = p.size * (1.8 + flare * 2.4);
          const glowR = arm * 1.15;
          const g = ctx.createRadialGradient(x, y, 0, x, y, glowR);
          g.addColorStop(0, `rgba(255, 253, 240, ${(alpha * 0.95).toFixed(3)})`);
          g.addColorStop(0.35, `rgba(254, 226, 132, ${(alpha * 0.45).toFixed(3)})`);
          g.addColorStop(1, "rgba(251, 191, 36, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, glowR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(255, 252, 235, ${(alpha * 0.92).toFixed(3)})`;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(x - arm, y);
          ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm);
          ctx.lineTo(x, y + arm);
          ctx.stroke();
        } else {
          // Fine shimmering gold stardust mote
          const alpha = Math.min(0.9, baseAlpha * 0.88);
          const rGlow = p.size * 3.1;
          const g = ctx.createRadialGradient(x, y, 0, x, y, rGlow);
          if (p.hueMix > 0.38) {
            g.addColorStop(0, `rgba(255, 251, 232, ${alpha.toFixed(3)})`);
            g.addColorStop(0.42, `rgba(252, 211, 77, ${(alpha * 0.5).toFixed(3)})`);
            g.addColorStop(1, "rgba(245, 158, 11, 0)");
          } else {
            // Subtle moonlit champagne-ivory highlight matching the midnight sapphire theme
            g.addColorStop(0, `rgba(255, 255, 248, ${alpha.toFixed(3)})`);
            g.addColorStop(0.42, `rgba(254, 240, 178, ${(alpha * 0.46).toFixed(3)})`);
            g.addColorStop(1, "rgba(186, 230, 253, 0)");
          }

          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, rGlow, 0, Math.PI * 2);
          ctx.fill();
        }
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

      drawParticleStream(t, dt, hasLeft, hasRight);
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
      spineRef: { current: RibbonSpine | null },
      orientation: "vertical" | "horizontal",
      src: string,
    ) => {
      if (isImageReady(ref.current)) {
        if (!spineRef.current) {
          spineRef.current = extractRibbonSpine(ref.current, orientation);
        }
        startOrRefresh();
        return;
      }
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
      img.onload = () => {
        ref.current = img;
        spineRef.current = extractRibbonSpine(img, orientation);
        startOrRefresh();
      };
      ref.current = img;
    };

    ensureImage(leftImgRef, leftSpineRef, "vertical", LEFT_SILK_SRC);
    ensureImage(rightImgRef, rightSpineRef, "horizontal", RIGHT_SILK_SRC);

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
