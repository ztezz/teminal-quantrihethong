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

const FLAKE_COUNTS: Record<SnowIntensity, number> = {
  gentle: 44,
  normal: 88,
  heavy: 148,
};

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
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let pointerX = -9999;
    let pointerY = -9999;

    const getTargetCount = () => {
      const base = FLAKE_COUNTS[intensity];
      const viewportFactor = width < 640 ? 0.55 : width < 1024 ? 0.78 : 1;
      const reduced =
        document.documentElement.dataset.reduceAnimation === "true" ? 0.45 : 1;
      return Math.max(18, Math.round(base * viewportFactor * reduced));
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

        // Wrap horizontally & reset vertically
        if (flake.x > width + 24) flake.x = -20;
        if (flake.x < -24) flake.x = width + 20;
        if (flake.y > height + 24) {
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
