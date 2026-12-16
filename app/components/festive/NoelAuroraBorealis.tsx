"use client";

import { useEffect, useRef } from "react";

type AuroraRibbon = {
  /** Normalized control anchors [x, y] in 0..1 of canvas */
  points: readonly [number, number][];
  rayHeight: number;
  speed: number;
  phase: number;
  opacity: number;
  palette: "emerald-violet" | "teal-magenta" | "violet-veil";
};

const RIBBONS: readonly AuroraRibbon[] = [
  // Left sweeping S-curve curtain (emerald base -> cyan -> luminous violet rays, matching 2fa.png left sky)
  {
    points: [
      [0.02, 0.68],
      [0.14, 0.56],
      [0.24, 0.62],
      [0.33, 0.36],
      [0.44, 0.22],
    ],
    rayHeight: 0.48,
    speed: 0.52,
    phase: 0.2,
    opacity: 1.0,
    palette: "emerald-violet",
  },
  // Secondary soft inner left fold for rich silky depth
  {
    points: [
      [0.08, 0.74],
      [0.21, 0.68],
      [0.31, 0.50],
      [0.41, 0.30],
    ],
    rayHeight: 0.38,
    speed: 0.42,
    phase: 2.1,
    opacity: 0.72,
    palette: "teal-magenta",
  },
  // Right sweeping arch curtain (sweeping behind Santa & curving down toward right horizon, matching 2fa.png right sky)
  {
    points: [
      [0.56, 0.22],
      [0.66, 0.38],
      [0.74, 0.64],
      [0.85, 0.58],
      [0.98, 0.66],
    ],
    rayHeight: 0.48,
    speed: 0.48,
    phase: 1.4,
    opacity: 1.0,
    palette: "emerald-violet",
  },
  // Secondary right curtain fold
  {
    points: [
      [0.60, 0.34],
      [0.71, 0.56],
      [0.82, 0.70],
      [0.94, 0.56],
    ],
    rayHeight: 0.36,
    speed: 0.38,
    phase: 3.6,
    opacity: 0.7,
    palette: "teal-magenta",
  },
  // High dreamy violet-lavender crown veil arching softly across the upper sky
  {
    points: [
      [0.16, 0.36],
      [0.36, 0.26],
      [0.64, 0.26],
      [0.84, 0.38],
    ],
    rayHeight: 0.34,
    speed: 0.32,
    phase: 4.5,
    opacity: 0.58,
    palette: "violet-veil",
  },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleSpline(points: readonly [number, number][], u: number): [number, number] {
  const n = points.length - 1;
  const scaled = Math.max(0, Math.min(n - 0.0001, u * n));
  const i = Math.floor(scaled);
  const t = scaled - i;
  const p0 = points[Math.max(0, i - 1)];
  const p1 = points[i];
  const p2 = points[Math.min(n, i + 1)];
  const p3 = points[Math.min(n, i + 2)];
  return [
    catmullRom(p0[0], p1[0], p2[0], p3[0], t),
    catmullRom(p0[1], p1[1], p2[1], p3[1], t),
  ];
}

function drawAuroraFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  isLight: boolean
) {
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";

  const strengthBoost = isLight ? 0.52 : 1.0;

  for (const ribbon of RIBBONS) {
    const steps = 84;
    const t = timeSec * ribbon.speed + ribbon.phase;

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      // Smooth envelope tapering off gently at both ends of each curtain
      const edgeFade = Math.sin(u * Math.PI);
      const env = Math.pow(Math.max(0, edgeFade), 0.72);
      if (env < 0.02) continue;

      const [bx, by] = sampleSpline(ribbon.points, u);

      // Silky multi-harmonic curtain undulation
      const waveX = Math.sin(u * 5.8 + t * 0.9) * 0.016 + Math.cos(u * 10.5 - t * 0.65) * 0.007;
      const waveY = Math.sin(u * 4.6 - t * 1.05) * 0.042 + Math.cos(u * 8.4 + t * 0.75) * 0.018;

      // Vertical aurora ray pillar shimmer (dancing silk folds!)
      const foldShimmer =
        0.52 +
        0.34 * Math.sin(u * 19.0 + t * 1.45) +
        0.24 * Math.cos(u * 31.0 - t * 1.1);
      const pillarPulse = Math.max(0.18, Math.min(1.25, foldShimmer));

      const x = (bx + waveX) * w;
      const baseY = (by + waveY) * h;
      const rayH = ribbon.rayHeight * h * (0.72 + 0.42 * pillarPulse) * (0.65 + 0.35 * env);
      const topY = baseY - rayH;

      // Slightly tilted vertical ray column for graceful perspective
      const colW = (w / steps) * (2.6 + 1.1 * env);
      const alpha = ribbon.opacity * env * pillarPulse * 0.145 * strengthBoost;

      const grad = ctx.createLinearGradient(x, baseY + h * 0.04, x, topY);
      if (ribbon.palette === "emerald-violet") {
        grad.addColorStop(0.0, "rgba(45, 212, 191, 0)");
        grad.addColorStop(0.16, `rgba(52, 245, 186, ${(alpha * 1.35).toFixed(4)})`);
        grad.addColorStop(0.36, `rgba(34, 211, 238, ${(alpha * 0.92).toFixed(4)})`);
        grad.addColorStop(0.68, `rgba(167, 102, 248, ${(alpha * 0.74).toFixed(4)})`);
        grad.addColorStop(1.0, "rgba(139, 92, 246, 0)");
      } else if (ribbon.palette === "teal-magenta") {
        grad.addColorStop(0.0, "rgba(16, 185, 129, 0)");
        grad.addColorStop(0.20, `rgba(45, 226, 200, ${(alpha * 1.1).toFixed(4)})`);
        grad.addColorStop(0.50, `rgba(129, 140, 248, ${(alpha * 0.82).toFixed(4)})`);
        grad.addColorStop(0.78, `rgba(217, 70, 239, ${(alpha * 0.56).toFixed(4)})`);
        grad.addColorStop(1.0, "rgba(192, 132, 252, 0)");
      } else {
        grad.addColorStop(0.0, "rgba(139, 92, 246, 0)");
        grad.addColorStop(0.28, `rgba(168, 85, 247, ${(alpha * 0.95).toFixed(4)})`);
        grad.addColorStop(0.62, `rgba(192, 132, 252, ${(alpha * 0.65).toFixed(4)})`);
        grad.addColorStop(1.0, "rgba(56, 189, 248, 0)");
      }

      ctx.fillStyle = grad;
      ctx.fillRect(x - colW * 0.5, topY, colW, rayH + h * 0.04);

      // Luminous silk lower-ridge highlight (gives the crisp glowing lower fold of real Northern Lights)
      if (ribbon.palette === "emerald-violet" && pillarPulse > 0.62) {
        const ridgeH = h * 0.055;
        const rGrad = ctx.createLinearGradient(x, baseY + ridgeH * 0.35, x, baseY - ridgeH);
        const rAlpha = alpha * 1.15;
        rGrad.addColorStop(0, "rgba(110, 231, 183, 0)");
        rGrad.addColorStop(0.45, `rgba(134, 255, 212, ${rAlpha.toFixed(4)})`);
        rGrad.addColorStop(1, "rgba(52, 211, 153, 0)");
        ctx.fillStyle = rGrad;
        ctx.fillRect(x - colW * 0.42, baseY - ridgeH, colW * 0.84, ridgeH * 1.35);
      }
    }
  }
}

export function NoelAuroraBorealis({ variant }: { variant: "share" | "vault" }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Lightweight internal buffer upscaled smoothly with GPU blur for silky low-CPU aurora
    const W = 520;
    const H = 260;
    canvas.width = W;
    canvas.height = H;

    const prefersReduced = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.reduceAnimation === "true";

    const isLightMode = () => document.documentElement.dataset.uiTheme === "light";

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 2.4; // Start on a gorgeous expressive curtain wave pose immediately!

    // Render first frame synchronously so initial paint & reduced-motion users see the aurora instantly
    drawAuroraFrame(ctx, W, H, elapsed, isLightMode());

    let frameTick = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      if (!document.hidden && !prefersReduced()) {
        elapsed += dt;
        // 30fps smooth render cadence — silky aurora motion with minimal CPU/GPU footprint
        frameTick += 1;
        if (frameTick % 2 === 0) {
          drawAuroraFrame(ctx, W, H, elapsed, isLightMode());
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };

    if (!prefersReduced()) {
      rafId = window.requestAnimationFrame(loop);
    }

    // Re-render immediately if user toggles Dark/Light theme while reduced-motion is enabled
    const mo = new MutationObserver(() => {
      drawAuroraFrame(ctx, W, H, elapsed, isLightMode());
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ui-theme", "data-reduce-animation"],
    });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      mo.disconnect();
    };
  }, []);

  return (
    <div className={`noel-aurora-layer is-${variant}`} aria-hidden="true">
      <canvas ref={canvasRef} className="noel-aurora-canvas" />
    </div>
  );
}
