"use client";

import { useEffect, useRef } from "react";
import type { SnowIntensity } from "@/lib/client/festive-preferences";
import { TET_CELEBRATE_EVENT } from "./NewYearDecorOverlay";

interface NewYearCanvasProps {
  enabled: boolean;
  intensity: SnowIntensity;
}

type FireworkShellStyle = "chrysanthemum" | "willow" | "doubleRing" | "crackle";

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  palette: readonly string[];
  trail: Array<{ x: number; y: number }>;
  grand?: boolean;
  shellStyle?: FireworkShellStyle;
  scale?: number;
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
  drag?: number;
  gravity?: number;
  crackle?: boolean;
  trailScale?: number;
}

interface FireworkFlash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  decay: number;
}

interface FireworkRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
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

const GRAND_FIREWORK_PALETTES: ReadonlyArray<readonly string[]> = [
  ["#fffbeb", "#fef08a", "#fbbf24", "#f59e0b", "#fb7185"], // Imperial Gold & Ruby
  ["#fff1f2", "#fb7185", "#f43f5e", "#fde047", "#fb923c"], // Phoenix Crimson & Amber
  ["#fdf4ff", "#f0abfc", "#e879f9", "#fde68a", "#fb7185"], // Neon Orchid & Gold
  ["#ecfdf5", "#6ee7b7", "#10b981", "#fef08a", "#38bdf8"], // Jade Emerald & Starlight
  ["#e0f2fe", "#7dd3fc", "#38bdf8", "#fef08a", "#ffffff"], // Sapphire & Silver Gold
  ["#fef9c3", "#fbbf24", "#f43f5e", "#38bdf8", "#a78bfa"], // Grand Festival Rainbow
];

const GRAND_SHELL_STYLES: readonly FireworkShellStyle[] = [
  "chrysanthemum",
  "willow",
  "doubleRing",
  "crackle",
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
    let flashes: FireworkFlash[] = [];
    let rings: FireworkRing[] = [];
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let launchCooldown = 420;
    let grandShowUntil = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVx = 0;
    let pointerVy = 0;
    let pointerActive = false;
    let lastTrailTime = 0;

    const getSparkCap = () => (performance.now() < grandShowUntil ? 1350 : 380);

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

    const spawnGrandRocket = (
      xRatio: number,
      targetYRatio: number,
      shellStyle?: FireworkShellStyle,
      scale = 1.15,
    ) => {
      const startX = Math.max(24, Math.min(width - 24, width * xRatio + (Math.random() - 0.5) * 36));
      const targetX = Math.max(36, Math.min(width - 36, width * xRatio + (Math.random() - 0.5) * Math.min(90, width * 0.08)));
      const targetY = Math.max(48, Math.min(height * 0.68, height * targetYRatio));
      const palette =
        GRAND_FIREWORK_PALETTES[
          Math.floor(Math.random() * GRAND_FIREWORK_PALETTES.length)
        ];
      const riseSpeed = 9.2 + Math.random() * 3.2;
      const travelFrames = Math.max(24, (height + 14 - targetY) / riseSpeed);
      const vx = (targetX - startX) / travelFrames;
      const chosenStyle =
        shellStyle ??
        GRAND_SHELL_STYLES[Math.floor(Math.random() * GRAND_SHELL_STYLES.length)];

      rockets.push({
        x: startX,
        y: height + 14,
        vx,
        vy: -riseSpeed,
        targetY,
        palette,
        trail: [],
        grand: true,
        shellStyle: chosenStyle,
        scale,
      });
    };

    const burstGrandShell = (
      cx: number,
      cy: number,
      style: FireworkShellStyle,
      palette: readonly string[],
      scale = 1.15,
    ) => {
      const glowColor = palette[1] ?? palette[0] ?? "#fde047";
      flashes.push({
        x: cx,
        y: cy,
        radius: 18 * scale,
        maxRadius: (125 + Math.random() * 45) * scale,
        color: glowColor,
        alpha: 0.56,
        decay: 0.042,
      });

      if (style === "doubleRing" || style === "chrysanthemum" || scale >= 1.3) {
        rings.push({
          x: cx,
          y: cy,
          radius: 8,
          maxRadius: (72 + Math.random() * 44) * scale,
          color: palette[0] ?? "#fef08a",
          alpha: 0.78,
          lineWidth: 2.2 * Math.min(1.4, scale),
        });
      }

      if (style === "willow") {
        const count = Math.round((64 + Math.random() * 18) * scale);
        const willowPalette = ["#fffbeb", "#fef08a", "#fde047", "#fbbf24", "#f59e0b"];
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
          const speed = (1.9 + Math.random() * 3.8) * scale;
          sparks.push({
            x: cx,
            y: cy,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            color: willowPalette[i % willowPalette.length],
            alpha: 0.98,
            decay: 0.0072 + Math.random() * 0.0045,
            size: (2.0 + Math.random() * 1.4) * Math.min(1.25, scale),
            twinkle: true,
            phase: Math.random() * Math.PI * 2,
            drag: 0.976,
            gravity: 0.058,
            trailScale: 2.35,
          });
        }
      } else if (style === "doubleRing") {
        const outerCount = Math.round(44 * scale);
        const innerCount = Math.round(28 * scale);
        const outerColor = palette[1] ?? "#fb7185";
        const innerColor = palette[3] ?? "#fef08a";
        for (let i = 0; i < outerCount; i += 1) {
          const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.04;
          const speed = (4.6 + Math.random() * 0.75) * scale;
          sparks.push({
            x: cx,
            y: cy,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 3 === 0 ? palette[0] : outerColor,
            alpha: 0.98,
            decay: 0.0105 + Math.random() * 0.005,
            size: (2.2 + Math.random() * 1.1) * Math.min(1.25, scale),
            twinkle: i % 2 === 0,
            phase: Math.random() * Math.PI * 2,
            drag: 0.966,
            gravity: 0.03,
            trailScale: 1.9,
          });
        }
        for (let i = 0; i < innerCount; i += 1) {
          const angle = (Math.PI * 2 * i) / innerCount + Math.PI / innerCount;
          const speed = (2.35 + Math.random() * 0.45) * scale;
          sparks.push({
            x: cx,
            y: cy,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: innerColor,
            alpha: 0.98,
            decay: 0.012 + Math.random() * 0.005,
            size: (1.9 + Math.random() * 1.0) * Math.min(1.2, scale),
            twinkle: true,
            phase: Math.random() * Math.PI * 2,
            drag: 0.962,
            gravity: 0.028,
            trailScale: 1.55,
          });
        }
      } else if (style === "crackle") {
        const count = Math.round((56 + Math.random() * 18) * scale);
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
          const speed = (2.1 + Math.random() * 4.4) * scale;
          sparks.push({
            x: cx,
            y: cy,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: palette[i % palette.length],
            alpha: 0.98,
            decay: 0.012 + Math.random() * 0.006,
            size: (2.1 + Math.random() * 1.4) * Math.min(1.25, scale),
            twinkle: true,
            phase: Math.random() * Math.PI * 2,
            drag: 0.964,
            gravity: 0.036,
            crackle: i % 3 === 0,
            trailScale: 1.85,
          });
        }
      } else {
        // Dense multi-layer chrysanthemum
        const count = Math.round((72 + Math.random() * 20) * scale);
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
          const layer = i % 3 === 0 ? 0.55 : i % 2 === 0 ? 0.85 : 1.12;
          const speed = (2.4 + Math.random() * 3.4) * layer * scale;
          sparks.push({
            x: cx,
            y: cy,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: palette[i % palette.length],
            alpha: 0.98,
            decay: 0.0095 + Math.random() * 0.006,
            size: (2.0 + Math.random() * 1.5) * Math.min(1.3, scale),
            twinkle: Math.random() < 0.65,
            phase: Math.random() * Math.PI * 2,
            drag: 0.968,
            gravity: 0.035,
            trailScale: 2.0,
          });
        }
      }

      const cap = getSparkCap();
      if (sparks.length > cap) {
        sparks = sparks.slice(sparks.length - cap);
      }
    };

    const burstRocket = (rocket: FireworkRocket) => {
      if (rocket.grand) {
        burstGrandShell(
          rocket.x,
          rocket.y,
          rocket.shellStyle ?? "chrysanthemum",
          rocket.palette,
          rocket.scale ?? 1.15,
        );
        return;
      }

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
      const cap = getSparkCap();
      if (sparks.length > cap) {
        sparks = sparks.slice(sparks.length - cap);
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
    const scheduleCelebrate = (delayMs: number, fn: () => void) => {
      const timer = window.setTimeout(() => {
        fn();
      }, delayMs);
      celebrateTimers.push(timer);
    };

    const launchGrandShow = () => {
      grandShowUntil = Math.max(grandShowUntil, performance.now() + 9200);

      // Wave 1 (0ms): Instant full-screen opening fan across the entire viewport
      const openingPositions: ReadonlyArray<readonly [number, number, FireworkShellStyle, number]> = [
        [0.14, 0.24, "chrysanthemum", 1.18],
        [0.32, 0.16, "doubleRing", 1.15],
        [0.50, 0.28, "willow", 1.28],
        [0.68, 0.16, "doubleRing", 1.15],
        [0.86, 0.24, "chrysanthemum", 1.18],
      ];
      for (let i = 0; i < openingPositions.length; i += 1) {
        const [xr, yr, style, scale] = openingPositions[i];
        const pal = GRAND_FIREWORK_PALETTES[i % GRAND_FIREWORK_PALETTES.length];
        scheduleCelebrate(i * 65, () => {
          burstGrandShell(width * xr, height * yr, style, pal, scale);
        });
      }
      // Immediate rising fan salvo from the bottom edge
      const openingFanX = [0.12, 0.31, 0.5, 0.69, 0.88];
      for (let i = 0; i < openingFanX.length; i += 1) {
        scheduleCelebrate(120 + i * 75, () => {
          spawnGrandRocket(openingFanX[i], 0.18 + (i % 2) * 0.16, "chrysanthemum", 1.15);
        });
      }

      // Wave 2 (900ms - 2650ms): Left-to-right and right-to-left sky sweeps
      const sweepLeftToRight = [0.08, 0.24, 0.42, 0.60, 0.78, 0.92];
      for (let i = 0; i < sweepLeftToRight.length; i += 1) {
        scheduleCelebrate(920 + i * 165, () => {
          spawnGrandRocket(
            sweepLeftToRight[i],
            0.14 + (i % 3) * 0.14,
            i % 2 === 0 ? "willow" : "doubleRing",
            1.15,
          );
        });
      }
      const sweepRightToLeft = [0.90, 0.72, 0.54, 0.36, 0.18];
      for (let i = 0; i < sweepRightToLeft.length; i += 1) {
        scheduleCelebrate(1950 + i * 155, () => {
          spawnGrandRocket(
            sweepRightToLeft[i],
            0.22 + (i % 2) * 0.18,
            i % 2 === 0 ? "crackle" : "chrysanthemum",
            1.2,
          );
        });
      }

      // Wave 3 (2950ms - 5250ms): Full-page saturation barrage (upper, mid & flank zones)
      const barrageCount = 14;
      for (let i = 0; i < barrageCount; i += 1) {
        scheduleCelebrate(2950 + i * 165, () => {
          const xRatio = 0.07 + Math.random() * 0.86;
          const yRatio = 0.12 + Math.random() * 0.48;
          const style = GRAND_SHELL_STYLES[i % GRAND_SHELL_STYLES.length];
          spawnGrandRocket(xRatio, yRatio, style, 1.08 + Math.random() * 0.26);
        });
      }

      // Wave 4 (5550ms - 7150ms): Grand Finale Wall & Imperial Supernova
      const finaleFanX = [0.09, 0.22, 0.36, 0.5, 0.64, 0.78, 0.91];
      for (let i = 0; i < finaleFanX.length; i += 1) {
        scheduleCelebrate(5550 + Math.abs(i - 3) * 70, () => {
          spawnGrandRocket(
            finaleFanX[i],
            0.14 + (i % 2) * 0.12,
            i % 2 === 0 ? "willow" : "doubleRing",
            1.28,
          );
        });
      }
      scheduleCelebrate(6350, () => {
        burstGrandShell(width * 0.22, height * 0.34, "willow", GRAND_FIREWORK_PALETTES[0], 1.35);
        burstGrandShell(width * 0.78, height * 0.34, "willow", GRAND_FIREWORK_PALETTES[1], 1.35);
      });
      scheduleCelebrate(6750, () => {
        burstGrandShell(width * 0.5, height * 0.26, "chrysanthemum", GRAND_FIREWORK_PALETTES[0], 1.55);
        burstGrandShell(width * 0.15, height * 0.46, "crackle", GRAND_FIREWORK_PALETTES[5], 1.2);
        burstGrandShell(width * 0.85, height * 0.46, "crackle", GRAND_FIREWORK_PALETTES[2], 1.2);
      });
    };

    const handleCelebrate = (event: Event) => {
      const reduced =
        document.documentElement.dataset.reduceAnimation === "true";
      if (reduced) return;
      const custom = event as CustomEvent<{ rockets?: number; mode?: "normal" | "grand" }>;
      if (custom.detail?.mode === "grand") {
        launchGrandShow();
        return;
      }
      const total = Math.max(2, Math.min(6, custom.detail?.rockets ?? 5));
      // Instant twin sky peonies for immediate feedback
      burstPeonyAt(width * (0.18 + Math.random() * 0.14), height * (0.18 + Math.random() * 0.14), 26);
      burstPeonyAt(width * (0.68 + Math.random() * 0.16), height * (0.16 + Math.random() * 0.14), 26);
      for (let i = 0; i < total; i += 1) {
        scheduleCelebrate(i * 190, () => {
          spawnRocket();
        });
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

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";

        // Luminous sky glow flashes at explosion centers
        if (flashes.length > 0) {
          const nextFlashes: FireworkFlash[] = [];
          for (const flash of flashes) {
            flash.radius += (flash.maxRadius - flash.radius) * 0.22 * dt;
            flash.alpha -= flash.decay * dt;
            if (flash.alpha <= 0.015) continue;
            const grad = ctx.createRadialGradient(
              flash.x,
              flash.y,
              0,
              flash.x,
              flash.y,
              flash.radius,
            );
            grad.addColorStop(0, flash.color);
            grad.addColorStop(0.42, flash.color);
            grad.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.globalAlpha = Math.max(0, Math.min(0.65, flash.alpha));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
            ctx.fill();
            nextFlashes.push(flash);
          }
          flashes = nextFlashes;
        }

        // Expanding shockwave / glitter rings for grand shells
        if (rings.length > 0) {
          const nextRings: FireworkRing[] = [];
          for (const ring of rings) {
            ring.radius += (ring.maxRadius - ring.radius) * 0.16 * dt;
            ring.alpha -= 0.032 * dt;
            if (ring.alpha <= 0.02) continue;
            ctx.globalAlpha = Math.max(0, Math.min(0.85, ring.alpha));
            ctx.strokeStyle = ring.color;
            ctx.lineWidth = Math.max(0.7, ring.lineWidth * ring.alpha);
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
            ctx.fillStyle = "transparent";
            ctx.stroke();
            nextRings.push(ring);
          }
          rings = nextRings;
        }

        const nextRockets: FireworkRocket[] = [];
        for (const rocket of rockets) {
          rocket.trail.push({ x: rocket.x, y: rocket.y });
          const maxTrail = rocket.grand ? 13 : 7;
          if (rocket.trail.length > maxTrail) rocket.trail.shift();

          rocket.x += rocket.vx * dt;
          rocket.y += rocket.vy * dt;
          rocket.vy += (rocket.grand ? 0.055 : 0.045) * dt;

          // Draw comet tail
          for (let t = 0; t < rocket.trail.length; t += 1) {
            const point = rocket.trail[t];
            const ratio = (t + 1) / rocket.trail.length;
            ctx.globalAlpha = ratio * (rocket.grand ? 0.85 : 0.55);
            ctx.fillStyle = rocket.grand ? "#fef08a" : "#fde68a";
            ctx.beginPath();
            ctx.arc(
              point.x,
              point.y,
              (rocket.grand ? 1.6 : 1.1) + ratio * (rocket.grand ? 2.0 : 1.1),
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }

          if (rocket.grand) {
            ctx.globalAlpha = 0.95;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(rocket.x, rocket.y, 2.8, 0, Math.PI * 2);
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
        const crackleSpawns: FireworkSpark[] = [];
        for (const spark of sparks) {
          spark.prevX = spark.x;
          spark.prevY = spark.y;
          const drag = spark.drag ?? 0.968;
          const gravity = spark.gravity ?? 0.032;
          const dragFactor = Math.pow(drag, dt);
          spark.vx *= dragFactor;
          spark.vy *= dragFactor;
          spark.vy += gravity * dt;
          spark.x += spark.vx * dt;
          spark.y += spark.vy * dt;
          spark.alpha -= spark.decay * dt;

          if (spark.crackle && spark.alpha <= 0.28) {
            spark.crackle = false;
            for (let c = 0; c < 3; c += 1) {
              const cAngle = Math.random() * Math.PI * 2;
              const cSpeed = 1.1 + Math.random() * 1.9;
              crackleSpawns.push({
                x: spark.x,
                y: spark.y,
                prevX: spark.x,
                prevY: spark.y,
                vx: Math.cos(cAngle) * cSpeed,
                vy: Math.sin(cAngle) * cSpeed,
                color: c === 0 ? "#ffffff" : "#fef08a",
                alpha: 0.92,
                decay: 0.042 + Math.random() * 0.018,
                size: 1.5 + Math.random() * 0.8,
                twinkle: true,
                phase: Math.random() * Math.PI * 2,
                drag: 0.94,
                gravity: 0.025,
              });
            }
          }

          if (spark.alpha <= 0.02) continue;

          const twinkleFactor = spark.twinkle
            ? 0.55 + 0.45 * Math.sin(elapsed * 14 + spark.phase)
            : 1;
          const drawAlpha = Math.max(0, Math.min(1, spark.alpha * twinkleFactor));
          const streak = spark.trailScale ?? 1;
          const tailX = spark.x - (spark.x - spark.prevX) * streak;
          const tailY = spark.y - (spark.y - spark.prevY) * streak;

          ctx.globalAlpha = drawAlpha;
          ctx.strokeStyle = spark.color;
          ctx.lineWidth = spark.size * 0.9;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(spark.x, spark.y);
          ctx.stroke();

          ctx.fillStyle = spark.color;
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size * 0.68, 0, Math.PI * 2);
          ctx.fill();

          nextSparks.push(spark);
        }
        if (crackleSpawns.length > 0) {
          const cap = getSparkCap();
          for (const cs of crackleSpawns) {
            if (nextSparks.length < cap) { nextSparks.push(cs); }
          }
        }
        sparks = nextSparks;
        ctx.restore();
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
