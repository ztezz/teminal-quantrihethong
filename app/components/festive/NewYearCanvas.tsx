"use client";

import { useEffect, useRef } from "react";
import type { SnowIntensity } from "@/lib/client/festive-preferences";
import { TET_CELEBRATE_EVENT } from "./NewYearDecorOverlay";

interface NewYearCanvasProps {
  enabled: boolean;
  intensity: SnowIntensity;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  palette: readonly string[];
  trail: Array<{ x: number; y: number }>;
}

interface FireworkSpark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  twinkle: boolean;
  phase: number;
}

interface SpringPetal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  extraVx: number;
  extraVy: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  kind: "mai" | "dao" | "sparkle";
}

const FIREWORK_PALETTES: ReadonlyArray<readonly string[]> = [
  ["#fde68a", "#fbbf24", "#f59e0b", "#fffbeb"], // Champagne Gold
  ["#fda4af", "#fb7185", "#f43f5e", "#fde68a"], // Crimson & Gold
  ["#fbcfe8", "#f472b6", "#fb7185", "#fef08a"], // Peach Blossom
  ["#6ee7b7", "#34d399", "#fde68a", "#a7f3d0"], // Jade Emerald & Gold
  ["#bae6fd", "#38bdf8", "#fde68a", "#e0f2fe"], // Starlight Cyan & Gold
];

const PETAL_COUNTS: Record<SnowIntensity, number> = {
  gentle: 22,
  normal: 42,
  heavy: 68,
};

const LAUNCH_INTERVAL_MS: Record<SnowIntensity, number> = {
  gentle: 3000,
  normal: 1750,
  heavy: 1050,
};

function createPetal(
  width: number,
  height: number,
  randomY: boolean,
): SpringPetal {
  const roll = Math.random();
  const kind: SpringPetal["kind"] =
    roll < 0.42 ? "mai" : roll < 0.78 ? "dao" : "sparkle";
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -20 - Math.random() * 40,
    size: kind === "sparkle" ? 1.5 + Math.random() * 1.8 : 4.2 + Math.random() * 3.4,
    speedY: kind === "sparkle" ? 0.28 + Math.random() * 0.35 : 0.45 + Math.random() * 0.55,
    speedX: -0.25 - Math.random() * 0.45,
    extraVx: 0,
    extraVy: 0,
    swayAmp: 0.4 + Math.random() * 0.85,
    swaySpeed: 0.5 + Math.random() * 0.85,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.028,
    opacity: kind === "sparkle" ? 0.45 + Math.random() * 0.45 : 0.48 + Math.random() * 0.36,
    kind,
  };
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  petal: SpringPetal,
  elapsed: number,
): void {
  if (petal.kind === "sparkle") {
    const pulse = 0.55 + 0.45 * Math.sin(elapsed * 3.2 + petal.phase);
    const alpha = petal.opacity * pulse;
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.fillStyle = `rgba(253, 230, 138, ${alpha})`;
    ctx.beginPath();
    ctx.arc(0, 0, petal.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(petal.x, petal.y);
  ctx.rotate(petal.rotation);
  const scaleY = 0.65 + 0.35 * Math.cos(elapsed * 1.6 + petal.phase);
  ctx.scale(1, scaleY);

  const color =
    petal.kind === "mai"
      ? `rgba(251, 191, 36, ${petal.opacity})`
      : `rgba(251, 113, 133, ${petal.opacity})`;
  const highlight =
    petal.kind === "mai"
      ? `rgba(254, 243, 199, ${petal.opacity * 0.85})`
      : `rgba(255, 228, 230, ${petal.opacity * 0.85})`;

  // Delicate curved blossom petal silhouette
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -petal.size * 0.65);
  ctx.bezierCurveTo(
    petal.size * 0.72,
    -petal.size * 0.55,
    petal.size * 0.75,
    petal.size * 0.55,
    0,
    petal.size * 0.8,
  );
  ctx.bezierCurveTo(
    -petal.size * 0.75,
    petal.size * 0.55,
    -petal.size * 0.72,
    -petal.size * 0.55,
    0,
    -petal.size * 0.65,
  );
  ctx.fill();

  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.arc(0, -petal.size * 0.1, petal.size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function NewYearCanvas({ enabled, intensity }: NewYearCanvasProps) {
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
    let petals: SpringPetal[] = [];
    let rockets: FireworkRocket[] = [];
    let sparks: FireworkSpark[] = [];
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let launchCooldown = 420;
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVx = 0;
    let pointerVy = 0;
    let pointerActive = false;
    let lastTrailTime = 0;

    const getTargetPetals = () => {
      const base = PETAL_COUNTS[intensity];
      const viewportFactor = width < 640 ? 0.55 : width < 1024 ? 0.78 : 1;
      const reduced =
        document.documentElement.dataset.reduceAnimation === "true" ? 0.5 : 1;
      return Math.max(12, Math.round(base * viewportFactor * reduced));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getTargetPetals();
      if (petals.length < target) {
        while (petals.length < target) {
          petals.push(createPetal(width, height, true));
        }
      } else if (petals.length > target) {
        petals = petals.slice(0, target);
      }
    };

    resize();

    const spawnRocket = () => {
      const margin = Math.min(120, width * 0.14);
      const x = margin + Math.random() * Math.max(40, width - margin * 2);
      const targetY = height * (0.14 + Math.random() * 0.34);
      const palette =
        FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const riseSpeed = 6.2 + Math.random() * 2.6;
      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 1.15,
        vy: -riseSpeed,
        targetY,
        palette,
        trail: [],
      });
    };

    const burstRocket = (rocket: FireworkRocket) => {
      const count =
        intensity === "heavy"
          ? 44 + Math.floor(Math.random() * 18)
          : intensity === "normal"
            ? 32 + Math.floor(Math.random() * 14)
            : 24 + Math.floor(Math.random() * 10);
      const ringBurst = Math.random() < 0.32;

      for (let i = 0; i < count; i += 1) {
        const angle = ringBurst
          ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08
          : Math.random() * Math.PI * 2;
        const speed = ringBurst
          ? 2.6 + Math.random() * 0.65
          : 1.1 + Math.random() * 3.4;
        const color =
          rocket.palette[Math.floor(Math.random() * rocket.palette.length)];
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          prevX: rocket.x,
          prevY: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 0.92,
          decay: 0.011 + Math.random() * 0.01,
          size: 1.4 + Math.random() * 1.6,
          twinkle: Math.random() < 0.45,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Cap total sparks for consistent 60fps performance
      if (sparks.length > 360) {
        sparks = sparks.slice(sparks.length - 360);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const nextX = event.clientX;
      const nextY = event.clientY;
      if (pointerActive) {
        const dx = nextX - pointerX;
        const dy = nextY - pointerY;
        pointerVx = pointerVx * 0.45 + Math.max(-36, Math.min(36, dx)) * 0.55;
        pointerVy = pointerVy * 0.45 + Math.max(-36, Math.min(36, dy)) * 0.55;

        const reduced =
          document.documentElement.dataset.reduceAnimation === "true";
        if (!reduced) {
          const speed = Math.hypot(dx, dy);
          const now = performance.now();
          if (speed > 5 && now - lastTrailTime > 32) {
            lastTrailTime = now;
            const palette = FIREWORK_PALETTES[Math.floor(Math.random() * 3)];
            sparks.push({
              x: nextX + (Math.random() - 0.5) * 10,
              y: nextY + (Math.random() - 0.5) * 10,
              prevX: nextX,
              prevY: nextY,
              vx: pointerVx * 0.08 + (Math.random() - 0.5) * 0.9,
              vy: pointerVy * 0.06 + 0.35 + Math.random() * 0.4,
              color: palette[Math.floor(Math.random() * palette.length)],
              alpha: 0.78,
              decay: 0.028 + Math.random() * 0.015,
              size: 1.4 + Math.random() * 1.1,
              twinkle: true,
              phase: Math.random() * Math.PI * 2,
            });
            if (sparks.length > 360) sparks.shift();
          }
        }
      }
      pointerX = nextX;
      pointerY = nextY;
      pointerActive = true;
    };

    const burstPeonyAt = (cx: number, cy: number, count: number) => {
      const palette =
        FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
        const speed = 1.6 + Math.random() * 2.9;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          color: palette[i % palette.length],
          alpha: 0.94,
          decay: 0.014 + Math.random() * 0.011,
          size: 1.5 + Math.random() * 1.4,
          twinkle: true,
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Inner golden crown ring
      const innerCount = Math.max(8, Math.floor(count * 0.45));
      for (let i = 0; i < innerCount; i += 1) {
        const angle = (Math.PI * 2 * i) / innerCount;
        const speed = 0.85 + Math.random() * 0.8;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.2,
          color: "#fef08a",
          alpha: 0.95,
          decay: 0.019 + Math.random() * 0.01,
          size: 1.35 + Math.random() * 0.9,
          twinkle: true,
          phase: Math.random() * Math.PI * 2,
        });
      }
      if (sparks.length > 420) {
        sparks = sparks.slice(sparks.length - 420);
      }
    };

    const celebrateTimers: number[] = [];
    const handleCelebrate = (event: Event) => {
      const reduced =
        document.documentElement.dataset.reduceAnimation === "true";
      if (reduced) return;
      const custom = event as CustomEvent<{ rockets?: number }>;
      const total = Math.max(2, Math.min(6, custom.detail?.rockets ?? 5));
      // Instant twin sky peonies for immediate feedback
      burstPeonyAt(width * (0.18 + Math.random() * 0.14), height * (0.18 + Math.random() * 0.14), 26);
      burstPeonyAt(width * (0.68 + Math.random() * 0.16), height * (0.16 + Math.random() * 0.14), 26);
      for (let i = 0; i < total; i += 1) {
        const timer = window.setTimeout(() => {
          spawnRocket();
        }, i * 190);
        celebrateTimers.push(timer);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const reduced =
        document.documentElement.dataset.reduceAnimation === "true";
      if (reduced) return;

      const clickX = event.clientX;
      const clickY = event.clientY;
      pointerX = clickX;
      pointerY = clickY;
      pointerActive = true;

      // Radial gust on nearby petals
      const burstRadius = 155;
      const burstRadiusSq = burstRadius * burstRadius;
      for (let i = 0; i < petals.length; i += 1) {
        const p = petals[i];
        const dx = p.x - clickX;
        const dy = p.y - clickY;
        const distSq = dx * dx + dy * dy;
        if (distSq > 1 && distSq < burstRadiusSq) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / burstRadius;
          p.extraVx += (dx / dist) * falloff * 3.4;
          p.extraVy += (dy / dist) * falloff * 3.0 - falloff * 0.7;
        }
      }

      // Clicking the open night sky / backdrop fires a lush full peony firework;
      // clicking UI surfaces keeps a subtle delicate sparkle burst
      const target = event.target as HTMLElement | null;
      const isInteractiveSurface = Boolean(
        target?.closest(
          "button, a, input, textarea, select, [role='button'], .noel-login-card, .app-panel, .festive-dock",
        ),
      );
      if (!isInteractiveSurface) {
        burstPeonyAt(clickX, clickY, 28);
        return;
      }

      const palette =
        FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const count = 12;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 1.4 + Math.random() * 2.1;
        sparks.push({
          x: clickX,
          y: clickY,
          prevX: clickX,
          prevY: clickY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          color: palette[i % palette.length],
          alpha: 0.88,
          decay: 0.022 + Math.random() * 0.012,
          size: 1.5 + Math.random() * 1.1,
          twinkle: true,
          phase: Math.random() * Math.PI * 2,
        });
      }
      if (sparks.length > 420) {
        sparks = sparks.slice(sparks.length - 420);
      }
    };

    const handlePointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      pointerVx = 0;
      pointerVy = 0;
      pointerActive = false;
    };

    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const rawDtMs = now - lastTime;
      const dt = Math.min(2.6, Math.max(0.25, rawDtMs / 16.667));
      lastTime = now;

      const reducedMotion =
        document.documentElement.dataset.reduceAnimation === "true";
      const speedScale = reducedMotion ? 0.35 : 1;
      elapsed += 0.016 * dt * speedScale;

      const velDecay = Math.pow(0.84, dt);
      pointerVx *= velDecay;
      pointerVy *= velDecay;

      ctx.clearRect(0, 0, width, height);

      // 1. Floating spring blossom petals & golden stardust
      const breeze = Math.sin(elapsed * 0.38) * 0.25;
      const pointerSpeed = Math.hypot(pointerVx, pointerVy);
      const interactRadius = 135;
      const interactRadiusSq = interactRadius * interactRadius;
      const petalDrag = Math.pow(0.93, dt);

      for (let i = 0; i < petals.length; i += 1) {
        const petal = petals[i];
        const sway =
          Math.sin(elapsed * petal.swaySpeed + petal.phase) * petal.swayAmp;

        if (!reducedMotion && pointerActive) {
          const dx = petal.x - pointerX;
          const dy = petal.y - pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq < interactRadiusSq && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / interactRadius;
            const push = falloff * falloff * 0.45 * dt;
            petal.extraVx += (dx / dist) * push;
            petal.extraVy += (dy / dist) * push * 0.55;
            if (pointerSpeed > 0.4) {
              const wake = falloff * 0.09 * dt;
              petal.extraVx += pointerVx * wake;
              petal.extraVy += pointerVy * wake * 0.7;
              petal.rotation += (pointerVx >= 0 ? 1 : -1) * falloff * 0.06 * dt;
            }
          }
        }

        petal.extraVx = Math.max(-7, Math.min(7, petal.extraVx * petalDrag));
        petal.extraVy = Math.max(-5, Math.min(6, petal.extraVy * petalDrag));

        petal.x += (petal.speedX + breeze + sway * 0.45 + petal.extraVx) * dt * speedScale;
        petal.y += (petal.speedY + petal.extraVy) * dt * speedScale;
        petal.rotation += petal.rotationSpeed * dt * speedScale;

        if (petal.x < -28) petal.x = width + 22;
        if (petal.x > width + 28) petal.x = -22;
        if (petal.y < -60) petal.y = -20;
        if (petal.y > height + 28) {
          petals[i] = createPetal(width, height, false);
          continue;
        }
        drawPetal(ctx, petal, elapsed);
      }

      // 2. Celebratory fireworks (disabled when reduceAnimation is enabled)
      if (!reducedMotion) {
        launchCooldown -= Math.min(rawDtMs, 100);
        const maxRockets = intensity === "heavy" ? 4 : intensity === "normal" ? 3 : 2;
        if (launchCooldown <= 0 && rockets.length < maxRockets) {
          spawnRocket();
          const baseInterval = LAUNCH_INTERVAL_MS[intensity];
          launchCooldown = baseInterval * (0.65 + Math.random() * 0.75);
        }

        const nextRockets: FireworkRocket[] = [];
        for (const rocket of rockets) {
          rocket.trail.push({ x: rocket.x, y: rocket.y });
          if (rocket.trail.length > 7) rocket.trail.shift();

          rocket.x += rocket.vx * dt;
          rocket.y += rocket.vy * dt;
          rocket.vy += 0.045 * dt;

          // Draw comet tail
          for (let t = 0; t < rocket.trail.length; t += 1) {
            const point = rocket.trail[t];
            const ratio = (t + 1) / rocket.trail.length;
            ctx.fillStyle = `rgba(253, 230, 138, ${ratio * 0.55})`;
            ctx.beginPath();
            ctx.arc(point.x, point.y, 1.1 + ratio * 1.1, 0, Math.PI * 2);
            ctx.fill();
          }

          if (rocket.y <= rocket.targetY || rocket.vy >= -0.6) {
            burstRocket(rocket);
          } else {
            nextRockets.push(rocket);
          }
        }
        rockets = nextRockets;

        const nextSparks: FireworkSpark[] = [];
        for (const spark of sparks) {
          spark.prevX = spark.x;
          spark.prevY = spark.y;
          spark.vx *= Math.pow(0.968, dt);
          spark.vy *= Math.pow(0.968, dt);
          spark.vy += 0.032 * dt;
          spark.x += spark.vx * dt;
          spark.y += spark.vy * dt;
          spark.alpha -= spark.decay * dt;

          if (spark.alpha <= 0.02) continue;

          const twinkleFactor = spark.twinkle
            ? 0.55 + 0.45 * Math.sin(elapsed * 14 + spark.phase)
            : 1;
          const drawAlpha = Math.max(0, Math.min(1, spark.alpha * twinkleFactor));

          ctx.save();
          ctx.globalAlpha = drawAlpha;
          ctx.strokeStyle = spark.color;
          ctx.lineWidth = spark.size * 0.85;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(spark.prevX, spark.prevY);
          ctx.lineTo(spark.x, spark.y);
          ctx.stroke();

          ctx.fillStyle = spark.color;
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          nextSparks.push(spark);
        }
        sparks = nextSparks;
      }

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
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener(TET_CELEBRATE_EVENT, handleCelebrate);
    document.addEventListener("visibilitychange", handleVisibility);

    startLoop();

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      for (const timer of celebrateTimers) {
        window.clearTimeout(timer);
      }
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener(TET_CELEBRATE_EVENT, handleCelebrate);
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
