"use client";

import { useEffect, useRef } from "react";

interface Tet2027RedSilkCanvasProps {
  active: boolean;
  animated: boolean;
  className?: string;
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

const RED_V2_BACKDROP_SRC = "/festive/tet/v2/red-v2-backdrop.webp";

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

function isImageReady(img: HTMLImageElement | null): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

/**
 * Smooth spatial mask controlling how strongly each region of mau_do_v2.png ripples:
 * - Zero at viewport borders (prevents any edge gaps)
 * - Strong along the flowing left, right, and lower red-gold silk ribbons
 * - Subtle breeze on upper branches/lanterns
 * - Calm in the center so the countdown & mascot remain razor-sharp
 */
function silkMotionMask(u: number, v: number): number {
  const edgeFade =
    Math.sin(Math.PI * Math.min(1, Math.max(0, u))) *
    Math.sin(Math.PI * Math.min(1, Math.max(0, v)));
  if (edgeFade <= 0.001) return 0;

  // Distance from the central countdown focus area (u ~ 0.5, v ~ 0.44)
  const cx = (u - 0.5) / 0.22;
  const cy = (v - 0.44) / 0.24;
  const centerQuiet = 1 - 0.82 * Math.exp(-(cx * cx + cy * cy));

  // Extra boost along the left/right ribbon flanks and lower ribbon sweep
  const flankBoost = Math.pow(Math.abs(u - 0.5) * 2, 1.15);
  const lowerRibbonBoost = Math.exp(-Math.pow((v - 0.78) / 0.22, 2)) * 0.75;
  const ribbonWeight = Math.min(1, 0.28 + flankBoost * 0.85 + lowerRibbonBoost);

  return Math.pow(edgeFade, 0.55) * centerQuiet * ribbonWeight;
}

export function Tet2027RedSilkCanvas({
  active,
  animated,
  className,
}: Tet2027RedSilkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);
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
      motesRef.current = createGoldMotes(54);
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

    const drawLivingBackdrop = (img: HTMLImageElement, t: number) => {
      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      if (imgW <= 0 || imgH <= 0) return;

      // Match CSS `object-fit: cover; object-position: center` exactly
      const canvasRatio = width / height;
      const imgRatio = imgW / imgH;
      let srcX = 0;
      let srcY = 0;
      let srcW = imgW;
      let srcH = imgH;

      if (canvasRatio > imgRatio) {
        srcH = imgW / canvasRatio;
        srcY = (imgH - srcH) * 0.5;
      } else {
        srcW = imgH * canvasRatio;
        srcX = (imgW - srcW) * 0.5;
      }

      if (!animated || reducedMotion) {
        ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, width, height);
        return;
      }

      // Base pass ensures zero gaps between displaced tiles
      ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, width, height);

      // Continuous 2D wave-mesh ripple directly on mau_do_v2.png's silk ribbons
      const cols = width < 768 ? 14 : 22;
      const rows = height < 640 ? 16 : 26;
      const cellSrcW = srcW / cols;
      const cellSrcH = srcH / rows;
      const cellDstW = width / cols;
      const cellDstH = height / rows;

      const maxDx = Math.min(13, width * 0.0085);
      const maxDy = Math.min(9.5, height * 0.0095);

      for (let r = 0; r < rows; r++) {
        const v = (r + 0.5) / rows;
        const sy = srcY + r * cellSrcH;
        const baseY = r * cellDstH;

        for (let c = 0; c < cols; c++) {
          const u = (c + 0.5) / cols;
          const mask = silkMotionMask(u, v);
          if (mask <= 0.04) continue;

          const waveA = Math.sin(u * 6.4 + v * 4.2 - t * 1.45);
          const waveB = Math.sin(u * 11.2 - v * 6.8 - t * 2.15 + 1.3);
          const waveC = Math.cos(v * 5.8 - u * 4.5 - t * 1.2 + 0.7);

          const dx = (waveA * 0.68 + waveB * 0.32) * maxDx * mask;
          const dy = (waveC * 0.65 + waveB * 0.35) * maxDy * mask;

          const sx = srcX + c * cellSrcW;
          const baseX = c * cellDstW;

          // Slight overlap (+1.35px) prevents any subpixel seams during wave stretch
          ctx.drawImage(
            img,
            sx,
            sy,
            cellSrcW + 0.8,
            cellSrcH + 0.8,
            baseX + dx - 0.65,
            baseY + dy - 0.65,
            cellDstW + 1.35,
            cellDstH + 1.35,
          );
        }
      }

      // Travelling warm golden silk-fold light highlights synced with the wave crests
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      const leftShimmerY = height * (0.28 + 0.44 * (0.5 + 0.5 * Math.sin(t * 0.68)));
      const leftGrad = ctx.createRadialGradient(
        width * 0.14,
        leftShimmerY,
        0,
        width * 0.14,
        leftShimmerY,
        width * 0.24,
      );
      leftGrad.addColorStop(0, "rgba(255, 224, 130, 0.14)");
      leftGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.05)");
      leftGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, width * 0.42, height);

      const rightShimmerY = height * (0.32 + 0.42 * (0.5 + 0.5 * Math.cos(t * 0.62 + 1.2)));
      const rightGrad = ctx.createRadialGradient(
        width * 0.86,
        rightShimmerY,
        0,
        width * 0.86,
        rightShimmerY,
        width * 0.24,
      );
      rightGrad.addColorStop(0, "rgba(255, 224, 130, 0.14)");
      rightGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.05)");
      rightGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = rightGrad;
      ctx.fillRect(width * 0.58, 0, width * 0.42, height);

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
        const alpha = fade * twinkle * 0.85;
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
          const arcY = height * (0.76 + Math.sin(progress * Math.PI) * 0.1);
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

      const img = backdropImgRef.current;
      if (isImageReady(img)) {
        drawLivingBackdrop(img, t);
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

    if (!backdropImgRef.current) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!disposed) {
          renderFrame(timeRef.current);
        }
      };
      img.src = RED_V2_BACKDROP_SRC;
      backdropImgRef.current = img;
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
