"use client";

import { useEffect, useRef } from "react";

interface Tet2027RedSilkCanvasProps {
  active: boolean;
  animated: boolean;
  className?: string;
}

interface RibbonLayerSpec {
  id: "topLeft" | "bottomLeft" | "right";
  src: string;
  /** Exact normalized rect inside the 16:9 mau_do_v2.png composition */
  normX: number;
  normY: number;
  normW: number;
  normH: number;
  anchor: "topLeft" | "left" | "right";
  slices: number;
  ampX: number;
  ampY: number;
  freq: number;
  speed: number;
  phase: number;
}

interface GoldSparkMote {
  zone: "left" | "right" | "lower";
  u: number;
  speedU: number;
  spread: number;
  phase: number;
  size: number;
  twinkleSpeed: number;
}

const STAGE_ASPECT = 16 / 9;

const RIBBON_LAYERS: RibbonLayerSpec[] = [
  {
    id: "topLeft",
    src: "/festive/tet/v2/red-v2-ribbon-top-left.webp",
    normX: 0.0,
    normY: 0.0,
    normW: 0.27096,
    normH: 0.33007,
    anchor: "topLeft",
    slices: 80,
    ampX: 9.5,
    ampY: 5.5,
    freq: 3.6,
    speed: 1.35,
    phase: 0.2,
  },
  {
    id: "bottomLeft",
    src: "/festive/tet/v2/red-v2-ribbon-bottom-left.webp",
    normX: 0.0,
    normY: 0.53399,
    normW: 0.30515,
    normH: 0.46601,
    anchor: "left",
    slices: 110,
    ampX: 12,
    ampY: 6.5,
    freq: 4.0,
    speed: 1.25,
    phase: 1.8,
  },
  {
    id: "right",
    src: "/festive/tet/v2/red-v2-ribbon-right.webp",
    normX: 0.71213,
    normY: 0.0,
    normW: 0.28787,
    normH: 1.0,
    anchor: "right",
    slices: 150,
    ampX: 12.5,
    ampY: 6.5,
    freq: 4.4,
    speed: 1.2,
    phase: 3.1,
  },
];

function createGoldMotes(count: number): GoldSparkMote[] {
  const motes: GoldSparkMote[] = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 131.7 + 293.3) * 43758.5453;
    const f1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 277.3 + 179.9) * 43758.5453;
    const f2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 433.1 + 89.7) * 43758.5453;
    const f3 = s3 - Math.floor(s3);
    const zone: GoldSparkMote["zone"] =
      i % 5 === 0 ? "lower" : i % 2 === 0 ? "left" : "right";
    motes.push({
      zone,
      u: f1,
      speedU: 0.016 + f2 * 0.024,
      spread: (f3 - 0.5) * 0.14,
      phase: f1 * Math.PI * 2,
      size: 1.2 + f2 * 2.3,
      twinkleSpeed: 2.0 + f3 * 3.0,
    });
  }
  return motes;
}

function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

/**
 * Computes the exact `object-fit: cover; object-position: center` transform
 * of the 16:9 stage onto the current viewport so separated ribbon layers stay
 * pixel-aligned with red-v2-bg-clean.webp at every screen aspect ratio.
 */
function getCoverStageRect(viewW: number, viewH: number) {
  const viewRatio = viewW / viewH;
  if (viewRatio > STAGE_ASPECT) {
    const stageW = viewW;
    const stageH = viewW / STAGE_ASPECT;
    return {
      offsetX: 0,
      offsetY: (viewH - stageH) * 0.5,
      stageW,
      stageH,
    };
  }
  const stageH = viewH;
  const stageW = viewH * STAGE_ASPECT;
  return {
    offsetX: (viewW - stageW) * 0.5,
    offsetY: 0,
    stageW,
    stageH,
  };
}

export function Tet2027RedSilkCanvas({
  active,
  animated,
  className,
}: Tet2027RedSilkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Partial<Record<RibbonLayerSpec["id"], HTMLImageElement>>>({});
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
      motesRef.current = createGoldMotes(56);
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

    const sampleRibbonOffset = (
      spec: RibbonLayerSpec,
      v: number,
      t: number,
      scaleFactor: number,
    ) => {
      // Smooth edge anchoring so ribbon ends attached to the viewport border never gap
      let anchorMask = 1;
      if (spec.anchor === "topLeft") {
        anchorMask = Math.sin(v * Math.PI * 0.88) * 0.85 + 0.15 * v;
      } else if (spec.anchor === "left") {
        anchorMask = Math.pow(
          Math.sin(Math.min(1, v * 0.94 + 0.06) * Math.PI),
          0.78,
        );
      } else {
        // Right full-height ribbon: anchored gently at top & bottom borders, lush wave along middle & tail
        anchorMask = Math.pow(Math.sin(v * Math.PI), 0.75);
      }

      const wave1 = Math.sin(v * spec.freq - t * spec.speed + spec.phase);
      const wave2 = Math.sin(
        v * (spec.freq * 1.55) - t * (spec.speed * 1.32) + spec.phase * 1.6,
      );
      const waveY = Math.cos(
        v * (spec.freq * 0.85) - t * (spec.speed * 0.85) + spec.phase,
      );

      const dx = (wave1 * 0.78 + wave2 * 0.22) * spec.ampX * scaleFactor * anchorMask;
      const dy = (waveY * 0.76 + wave2 * 0.24) * spec.ampY * scaleFactor * anchorMask;
      const widthBreath = 1 + wave1 * 0.014 * anchorMask;

      return { dx, dy, widthBreath };
    };

    const drawFlowingRibbon = (
      spec: RibbonLayerSpec,
      img: HTMLImageElement,
      stage: { offsetX: number; offsetY: number; stageW: number; stageH: number },
      t: number,
    ) => {
      const dstX = stage.offsetX + spec.normX * stage.stageW;
      const dstY = stage.offsetY + spec.normY * stage.stageH;
      const dstW = spec.normW * stage.stageW;
      const dstH = spec.normH * stage.stageH;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      if (!animated || reducedMotion) {
        ctx.drawImage(img, dstX, dstY, dstW, dstH);
        return;
      }

      const scaleFactor = Math.min(1.25, Math.max(0.65, stage.stageW / 1440));
      // Target ~2.5px per slice on desktop (~3.5px on mobile) so adjacent horizontal
      // deltas stay sub-pixel (< 0.3px) with zero stair-stepping or jagged edges
      const targetSlicePx = width < 768 ? 3.5 : 2.5;
      const slices = Math.max(
        spec.slices,
        Math.min(320, Math.ceil(dstH / targetSlicePx)),
      );
      const srcSliceH = img.naturalHeight / slices;

      let prev = sampleRibbonOffset(spec, 0, t, scaleFactor);
      let y0 = dstY + prev.dy;

      for (let i = 0; i < slices; i++) {
        const v1 = (i + 1) / slices;
        const next = sampleRibbonOffset(spec, v1, t, scaleFactor);
        // Continuous edge-to-edge Y mapping guarantees zero horizontal cracks or double-overlap
        const y1 = Math.max(y0 + 0.5, dstY + v1 * dstH + next.dy);

        const dx = (prev.dx + next.dx) * 0.5;
        const widthBreath = (prev.widthBreath + next.widthBreath) * 0.5;
        const sliceDstW = dstW * widthBreath;
        const xAdjust = spec.anchor === "right" ? dstW - sliceDstW : 0;

        const srcY = i * srcSliceH;
        const srcH = Math.min(img.naturalHeight - srcY, srcSliceH);
        const sliceDstH = y1 - y0 + (i < slices - 1 ? 0.6 : 0);

        ctx.drawImage(
          img,
          0,
          srcY,
          img.naturalWidth,
          srcH,
          dstX + xAdjust + dx,
          y0,
          sliceDstW,
          sliceDstH,
        );

        prev = next;
        y0 = y1;
      }
    };

    const drawSilkShimmer = (t: number) => {
      if (!animated || reducedMotion) return;

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      const leftShimmerY = height * (0.24 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.68)));
      const leftGrad = ctx.createRadialGradient(
        width * 0.12,
        leftShimmerY,
        0,
        width * 0.12,
        leftShimmerY,
        width * 0.22,
      );
      leftGrad.addColorStop(0, "rgba(255, 224, 130, 0.13)");
      leftGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.05)");
      leftGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, width * 0.38, height);

      const rightShimmerY = height * (0.28 + 0.48 * (0.5 + 0.5 * Math.cos(t * 0.62 + 1.2)));
      const rightGrad = ctx.createRadialGradient(
        width * 0.88,
        rightShimmerY,
        0,
        width * 0.88,
        rightShimmerY,
        width * 0.22,
      );
      rightGrad.addColorStop(0, "rgba(255, 224, 130, 0.13)");
      rightGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.05)");
      rightGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = rightGrad;
      ctx.fillRect(width * 0.62, 0, width * 0.38, height);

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
        const twinkle =
          0.38 + 0.62 * (0.5 + 0.5 * Math.sin(t * m.twinkleSpeed + m.phase));
        const alpha = fade * twinkle * 0.86;
        if (alpha <= 0.03) continue;

        let mx = 0;
        let my = 0;

        if (m.zone === "left") {
          const baseX = width * (0.04 + progress * 0.24);
          const swayX = Math.sin(progress * 5.2 - t * 1.25 + m.phase) * width * 0.025;
          mx = Math.min(width * 0.34, baseX + swayX + m.spread * width * 0.35);
          my = height * (0.86 - progress * 0.68) + Math.cos(t * 0.9 + m.phase) * 8;
        } else if (m.zone === "right") {
          const baseX = width * (0.96 - progress * 0.24);
          const swayX = Math.sin(progress * 5.0 - t * 1.18 + m.phase) * width * 0.025;
          mx = Math.max(width * 0.66, baseX + swayX + m.spread * width * 0.35);
          my = height * (0.86 - progress * 0.68) + Math.sin(t * 0.85 + m.phase) * 8;
        } else {
          mx = width * (0.14 + progress * 0.72);
          const arcY = height * (0.78 + Math.sin(progress * Math.PI) * 0.1);
          const waveY = Math.sin(progress * 6.0 - t * 1.35 + m.phase) * height * 0.022;
          my = arcY + waveY + m.spread * height * 0.28;
        }

        const radius = m.size * (0.85 + 0.35 * twinkle);
        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, radius * 3.8);
        grad.addColorStop(0, `rgba(255, 250, 214, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.38, `rgba(253, 214, 96, ${(alpha * 0.6).toFixed(3)})`);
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

      const stage = getCoverStageRect(width, height);
      for (let i = 0; i < RIBBON_LAYERS.length; i++) {
        const spec = RIBBON_LAYERS[i];
        const img = imagesRef.current[spec.id];
        if (isImageReady(img)) {
          drawFlowingRibbon(spec, img, stage, t);
        }
      }

      drawSilkShimmer(t);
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

    for (let i = 0; i < RIBBON_LAYERS.length; i++) {
      const spec = RIBBON_LAYERS[i];
      if (!imagesRef.current[spec.id]) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (!disposed) {
            renderFrame(timeRef.current);
          }
        };
        img.src = spec.src;
        imagesRef.current[spec.id] = img;
      }
    }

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
