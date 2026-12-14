"use client";

import { useEffect, useRef } from "react";
import type { SnowIntensity } from "@/lib/client/festive-preferences";

interface SnowfallCanvasProps {
  enabled: boolean;
  intensity: SnowIntensity;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  opacity: number;
  depth: number; // 0 = distant, 1 = mid, 2 = foreground
  crystal: boolean;
  rotation: number;
  rotationSpeed: number;
}

interface SnowSparkle {
  xRatio: number;
  depthRatio: number;
  phase: number;
  speed: number;
  size: number;
}

const FLAKE_COUNTS: Record<SnowIntensity, number> = {
  gentle: 44,
  normal: 88,
  heavy: 148,
};

const MAX_BANK_HEIGHT: Record<SnowIntensity, number> = {
  gentle: 20,
  normal: 28,
  heavy: 36,
};

const BANK_STEP = 6;

function createSnowflake(
  width: number,
  height: number,
  randomY: boolean,
): Snowflake {
  const depthRoll = Math.random();
  const depth = depthRoll < 0.45 ? 0 : depthRoll < 0.82 ? 1 : 2;

  const radius =
    depth === 0
      ? 1.0 + Math.random() * 1.1
      : depth === 1
        ? 1.8 + Math.random() * 1.6
        : 2.9 + Math.random() * 2.2;

  const speedY =
    depth === 0
      ? 0.32 + Math.random() * 0.35
      : depth === 1
        ? 0.65 + Math.random() * 0.55
        : 1.05 + Math.random() * 0.8;

  const opacity =
    depth === 0
      ? 0.28 + Math.random() * 0.25
      : depth === 1
        ? 0.48 + Math.random() * 0.3
        : 0.68 + Math.random() * 0.28;

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -radius * 3 - Math.random() * 40,
    radius,
    speedY,
    speedX: (Math.random() - 0.42) * (0.25 + depth * 0.18),
    swayAmp: 0.35 + Math.random() * (0.55 + depth * 0.35),
    swaySpeed: 0.45 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    opacity,
    depth,
    crystal: depth === 2 && Math.random() < 0.42,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.018,
  };
}

function createSnowSparkles(count: number): SnowSparkle[] {
  const items: SnowSparkle[] = [];
  for (let i = 0; i < count; i += 1) {
    items.push({
      xRatio: (i + 0.2 + Math.random() * 0.6) / count,
      depthRatio: 0.12 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      speed: 1.4 + Math.random() * 1.8,
      size: 1.1 + Math.random() * 1.4,
    });
  }
  return items;
}

function createInitialBank(cols: number, baseHeight: number): Float32Array {
  const bank = new Float32Array(cols);
  for (let i = 0; i < cols; i += 1) {
    const t = cols > 1 ? i / (cols - 1) : 0;
    const undulation =
      Math.sin(t * Math.PI * 5.2 + 0.4) * 1.6 +
      Math.cos(t * Math.PI * 11.4) * 0.85;
    bank[i] = Math.max(2.2, baseHeight + undulation);
  }
  return bank;
}

function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  opacity: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(226, 245, 255, ${opacity})`;
  ctx.lineWidth = Math.max(0.75, radius * 0.2);
  ctx.lineCap = "round";

  const arm = radius * 1.55;
  const branch = arm * 0.42;

  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * arm, sin * arm);

    const midX = cos * arm * 0.6;
    const midY = sin * arm * 0.6;
    const leftAngle = angle - 0.58;
    const rightAngle = angle + 0.58;
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + Math.cos(leftAngle) * branch, midY + Math.sin(leftAngle) * branch);
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + Math.cos(rightAngle) * branch, midY + Math.sin(rightAngle) * branch);
  }
  ctx.stroke();
  ctx.restore();
}

function drawAccumulatedSnow(
  ctx: CanvasRenderingContext2D,
  bank: Float32Array,
  width: number,
  height: number,
  maxBankHeight: number,
  elapsed: number,
  sparkles: SnowSparkle[],
): void {
  const cols = bank.length;
  if (cols < 2) return;

  // Back frosted drift layer for soft depth
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let i = 0; i < cols; i += 1) {
    const x = Math.min(width, i * BANK_STEP);
    const wave = Math.sin(i * 0.08 + 1.1) * 2.2 + 2.8;
    const y = height - Math.min(maxBankHeight + 6, bank[i] * 1.12 + wave);
    if (i === 0) {
      ctx.lineTo(x, y);
    } else {
      const prevX = (i - 1) * BANK_STEP;
      const prevWave = Math.sin((i - 1) * 0.08 + 1.1) * 2.2 + 2.8;
      const prevY =
        height - Math.min(maxBankHeight + 6, bank[i - 1] * 1.12 + prevWave);
      ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
    }
  }
  ctx.lineTo(width, height);
  ctx.closePath();

  const backGrad = ctx.createLinearGradient(0, height - maxBankHeight - 8, 0, height);
  backGrad.addColorStop(0, "rgba(186, 230, 253, 0.24)");
  backGrad.addColorStop(1, "rgba(125, 211, 252, 0.08)");
  ctx.fillStyle = backGrad;
  ctx.fill();

  // Main accumulated snowbank shaped dynamically by landed snowflakes
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height - bank[0]);
  for (let i = 1; i < cols; i += 1) {
    const prevX = (i - 1) * BANK_STEP;
    const prevY = height - bank[i - 1];
    const x = Math.min(width, i * BANK_STEP);
    const y = height - bank[i];
    ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
  }
  ctx.lineTo(width, height - bank[cols - 1]);
  ctx.lineTo(width, height);
  ctx.closePath();

  const snowGrad = ctx.createLinearGradient(0, height - maxBankHeight - 4, 0, height);
  snowGrad.addColorStop(0, "rgba(248, 252, 255, 0.86)");
  snowGrad.addColorStop(0.45, "rgba(224, 242, 254, 0.64)");
  snowGrad.addColorStop(1, "rgba(186, 230, 253, 0.32)");
  ctx.fillStyle = snowGrad;
  ctx.fill();

  // Crisp bright snow crest highlight
  ctx.beginPath();
  ctx.moveTo(0, height - bank[0]);
  for (let i = 1; i < cols; i += 1) {
    const prevX = (i - 1) * BANK_STEP;
    const prevY = height - bank[i - 1];
    const x = Math.min(width, i * BANK_STEP);
    const y = height - bank[i];
    ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
  }
  ctx.lineTo(width, height - bank[cols - 1]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Subtle glinting ice sparkles on settled snow
  for (let i = 0; i < sparkles.length; i += 1) {
    const sparkle = sparkles[i];
    const sx = sparkle.xRatio * width;
    const col = Math.min(cols - 1, Math.max(0, Math.round(sx / BANK_STEP)));
    const depthHere = bank[col];
    if (depthHere < 6) continue;
    const sy = height - depthHere * (1 - sparkle.depthRatio * 0.72);
    const twinkle = 0.5 + 0.5 * Math.sin(elapsed * sparkle.speed + sparkle.phase);
    const alpha = twinkle * twinkle * 0.72;
    if (alpha < 0.08) continue;

    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sparkle.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function SnowfallCanvas({ enabled, intensity }: SnowfallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let snowBank: Float32Array = new Float32Array(2);
    let sparkles: SnowSparkle[] = createSnowSparkles(26);
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let relaxCounter = 0;
    let pointerX = -9999;
    let pointerY = -9999;

    const getMaxBankHeight = () => {
      const base = MAX_BANK_HEIGHT[intensity];
      return width < 640 ? Math.round(base * 0.58) : base;
    };

    const getTargetCount = () => {
      const base = FLAKE_COUNTS[intensity];
      const viewportFactor = width < 640 ? 0.55 : width < 1024 ? 0.78 : 1;
      const reduced =
        document.documentElement.dataset.reduceAnimation === "true" ? 0.45 : 1;
      return Math.max(18, Math.round(base * viewportFactor * reduced));
    };

    const depositSnow = (x: number, radius: number, maxH: number) => {
      const cols = snowBank.length;
      if (cols < 2) return;
      const center = Math.min(cols - 1, Math.max(0, Math.round(x / BANK_STEP)));
      const spreadCols = 5;
      const baseAmount = 0.24 + radius * 0.14;

      for (let offset = -spreadCols; offset <= spreadCols; offset += 1) {
        const idx = center + offset;
        if (idx < 0 || idx >= cols) continue;
        const weight = Math.exp(-(offset * offset) / 7.5);
        // Slow down growth smoothly as snow approaches max height
        const headroom = Math.max(0.08, (maxH - snowBank[idx]) / maxH);
        const nextVal = snowBank[idx] + baseAmount * weight * headroom;
        snowBank[idx] = Math.min(maxH, nextVal);
      }
    };

    const relaxSnowBank = () => {
      const cols = snowBank.length;
      if (cols < 3) return;
      // Gentle avalanche smoothing so piles form soft natural snowdrifts
      for (let i = 1; i < cols - 1; i += 1) {
        const avg = (snowBank[i - 1] + snowBank[i] * 2 + snowBank[i + 1]) * 0.25;
        snowBank[i] += (avg - snowBank[i]) * 0.14;
      }
    };

    const resize = () => {
      const prevBank = snowBank;
      const prevCols = prevBank.length;

      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const nextCols = Math.max(2, Math.ceil(width / BANK_STEP) + 1);
      const maxH = getMaxBankHeight();
      if (prevCols > 2) {
        // Resample existing accumulated snow smoothly across the new width
        const resampled = new Float32Array(nextCols);
        for (let i = 0; i < nextCols; i += 1) {
          const srcPos = (i / (nextCols - 1)) * (prevCols - 1);
          const lo = Math.floor(srcPos);
          const hi = Math.min(prevCols - 1, lo + 1);
          const frac = srcPos - lo;
          resampled[i] = Math.min(
            maxH,
            prevBank[lo] * (1 - frac) + prevBank[hi] * frac,
          );
        }
        snowBank = resampled;
      } else {
        snowBank = createInitialBank(nextCols, Math.min(6, maxH * 0.24));
      }

      sparkles = createSnowSparkles(width < 640 ? 14 : 28);

      const target = getTargetCount();
      if (flakes.length < target) {
        while (flakes.length < target) {
          flakes.push(createSnowflake(width, height, true));
        }
      } else if (flakes.length > target) {
        flakes = flakes.slice(0, target);
      }
    };

    resize();

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
    };

    const handlePointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const rawDt = (now - lastTime) / 16.667;
      const dt = Math.min(2.6, Math.max(0.25, rawDt));
      lastTime = now;

      const reducedMotion =
        document.documentElement.dataset.reduceAnimation === "true";
      const speedScale = reducedMotion ? 0.35 : 1;
      elapsed += 0.016 * dt * speedScale;

      ctx.clearRect(0, 0, width, height);

      // Gentle slowly shifting winter breeze
      const globalWind = Math.sin(elapsed * 0.32) * 0.28 + Math.cos(elapsed * 0.14) * 0.16;
      const maxH = getMaxBankHeight();
      const cols = snowBank.length;

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        const sway =
          Math.sin(elapsed * flake.swaySpeed + flake.phase) * flake.swayAmp;

        flake.x += (flake.speedX + globalWind + sway * 0.45) * dt * speedScale;
        flake.y += flake.speedY * dt * speedScale;
        flake.rotation += flake.rotationSpeed * dt * speedScale;

        // Subtle pointer breeze push
        if (!reducedMotion && pointerX > -500) {
          const dx = flake.x - pointerX;
          const dy = flake.y - pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 9200 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const force = ((96 - dist) / 96) * 0.55 * (0.5 + flake.depth * 0.35);
            flake.x += (dx / dist) * force * dt;
            flake.y += (dy / dist) * force * 0.35 * dt;
          }
        }

        // Wrap horizontally
        if (flake.x > width + 24) flake.x = -20;
        if (flake.x < -24) flake.x = width + 20;

        // Check landing on the accumulated snowbank
        const col = Math.min(cols - 1, Math.max(0, Math.round(flake.x / BANK_STEP)));
        const surfaceY = height - snowBank[col] + 2;
        if (flake.y >= surfaceY) {
          depositSnow(flake.x, flake.radius, maxH);
          flakes[i] = createSnowflake(width, height, false);
          continue;
        }

        if (flake.crystal) {
          drawCrystalFlake(
            ctx,
            flake.x,
            flake.y,
            flake.radius,
            flake.rotation,
            flake.opacity,
          );
        } else {
          const glow = ctx.createRadialGradient(
            flake.x,
            flake.y,
            0,
            flake.x,
            flake.y,
            flake.radius * 1.9,
          );
          glow.addColorStop(0, `rgba(248, 252, 255, ${flake.opacity})`);
          glow.addColorStop(0.55, `rgba(186, 230, 253, ${flake.opacity * 0.55})`);
          glow.addColorStop(1, "rgba(186, 230, 253, 0)");

          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      relaxCounter += 1;
      if (relaxCounter >= 4) {
        relaxCounter = 0;
        relaxSnowBank();
      }

      // Draw settled snowbank at the bottom of the screen
      drawAccumulatedSnow(ctx, snowBank, width, height, maxH, elapsed, sparkles);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (rafId !== null || document.hidden) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        startLoop();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibility);

    startLoop();

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [enabled, intensity]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="festive-snow-canvas"
    />
  );
}
