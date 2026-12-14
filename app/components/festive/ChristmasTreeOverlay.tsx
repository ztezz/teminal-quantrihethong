"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { playFestiveBell } from "@/lib/client/festive-sfx";

interface ChristmasTreeOverlayProps {
  enabled: boolean;
  musicPlaying?: boolean;
  sfxVolume?: number;
}

type TreeLightMode = "warm" | "chase" | "sparkle";

interface TwinkleLight {
  id: string;
  left: string;
  top: string;
  size: number;
  color: string;
  delay: string;
  duration: string;
}

interface TreeBulb {
  id: string;
  cx: number;
  cy: number;
  r: number;
  color: string;
  delay: string;
  duration: string;
}

const LIGHT_MODE_CYCLE: TreeLightMode[] = ["warm", "chase", "sparkle"];

const LIGHT_MODE_LABELS: Record<TreeLightMode, string> = {
  warm: "Đèn ấm dịu",
  chase: "Đèn đuổi màu",
  sparkle: "Đèn lấp lánh",
};

const AMBIENT_LIGHTS: TwinkleLight[] = [
  { id: "a1", left: "6%", top: "14%", size: 5, color: "#fde047", delay: "0s", duration: "2.8s" },
  { id: "a2", left: "15%", top: "28%", size: 4, color: "#38bdf8", delay: "0.7s", duration: "3.4s" },
  { id: "a3", left: "24%", top: "16%", size: 4, color: "#fb7185", delay: "1.3s", duration: "2.5s" },
  { id: "a4", left: "36%", top: "18%", size: 5, color: "#34d399", delay: "0.4s", duration: "3.1s" },
  { id: "a5", left: "48%", top: "14%", size: 4, color: "#fde047", delay: "1.9s", duration: "2.9s" },
  { id: "a6", left: "61%", top: "16%", size: 5, color: "#fb923c", delay: "0.9s", duration: "3.3s" },
  { id: "a7", left: "73%", top: "15%", size: 4, color: "#38bdf8", delay: "1.5s", duration: "2.6s" },
  { id: "a8", left: "84%", top: "22%", size: 5, color: "#fb7185", delay: "0.2s", duration: "3.0s" },
  { id: "a9", left: "93%", top: "17%", size: 4, color: "#fde047", delay: "1.1s", duration: "2.7s" },
  { id: "a10", left: "10%", top: "52%", size: 4, color: "#34d399", delay: "1.7s", duration: "3.5s" },
  { id: "a11", left: "28%", top: "44%", size: 3.5, color: "#fde047", delay: "0.5s", duration: "3.2s" },
  { id: "a12", left: "78%", top: "42%", size: 4, color: "#38bdf8", delay: "2.1s", duration: "2.9s" },
  { id: "a13", left: "91%", top: "56%", size: 4.5, color: "#fb923c", delay: "0.8s", duration: "3.1s" },
  { id: "a14", left: "22%", top: "74%", size: 4, color: "#fb7185", delay: "1.4s", duration: "2.8s" },
  { id: "a15", left: "66%", top: "78%", size: 4, color: "#34d399", delay: "0.3s", duration: "3.6s" },
  { id: "a16", left: "86%", top: "76%", size: 5, color: "#fde047", delay: "1.8s", duration: "2.6s" },
];

const TREE_BULBS: TreeBulb[] = [
  { id: "t1", cx: 110, cy: 76, r: 3.6, color: "#fde047", delay: "0s", duration: "1.7s" },
  { id: "t2", cx: 95, cy: 102, r: 3.8, color: "#fb7185", delay: "0.4s", duration: "2.1s" },
  { id: "t3", cx: 124, cy: 106, r: 3.6, color: "#38bdf8", delay: "0.9s", duration: "1.8s" },
  { id: "t4", cx: 82, cy: 138, r: 4, color: "#34d399", delay: "0.2s", duration: "2.3s" },
  { id: "t5", cx: 112, cy: 132, r: 4.2, color: "#fb923c", delay: "1.1s", duration: "1.9s" },
  { id: "t6", cx: 139, cy: 141, r: 3.8, color: "#fde047", delay: "0.6s", duration: "2.0s" },
  { id: "t7", cx: 69, cy: 177, r: 4.2, color: "#fb7185", delay: "1.3s", duration: "2.2s" },
  { id: "t8", cx: 98, cy: 172, r: 4, color: "#38bdf8", delay: "0.3s", duration: "1.6s" },
  { id: "t9", cx: 128, cy: 179, r: 4.2, color: "#fde047", delay: "0.8s", duration: "2.4s" },
  { id: "t10", cx: 152, cy: 184, r: 3.8, color: "#34d399", delay: "1.5s", duration: "1.9s" },
  { id: "t11", cx: 56, cy: 221, r: 4.4, color: "#fb923c", delay: "0.5s", duration: "2.1s" },
  { id: "t12", cx: 88, cy: 218, r: 4.2, color: "#fde047", delay: "1.2s", duration: "1.7s" },
  { id: "t13", cx: 118, cy: 224, r: 4.4, color: "#fb7185", delay: "0.1s", duration: "2.3s" },
  { id: "t14", cx: 147, cy: 217, r: 4.2, color: "#38bdf8", delay: "0.9s", duration: "2.0s" },
  { id: "t15", cx: 168, cy: 228, r: 4, color: "#fde047", delay: "1.6s", duration: "1.8s" },
];

const STAR_BURST_VECTORS = [
  { id: "b1", tx: "-44px", ty: "-34px", color: "#fde047" },
  { id: "b2", tx: "0px", ty: "-54px", color: "#fef08a" },
  { id: "b3", tx: "44px", ty: "-34px", color: "#38bdf8" },
  { id: "b4", tx: "-54px", ty: "2px", color: "#34d399" },
  { id: "b5", tx: "54px", ty: "2px", color: "#fb7185" },
  { id: "b6", tx: "-32px", ty: "32px", color: "#fb923c" },
  { id: "b7", tx: "32px", ty: "32px", color: "#fde047" },
];

function FrostCornerOrnament({
  corner,
}: {
  corner: "tl" | "tr" | "bl" | "br";
}) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`festive-frost-corner is-${corner}`}
    >
      <defs>
        <radialGradient id={`frost-grad-${corner}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(8 8) scale(130)">
          <stop stopColor="#e0f2fe" stopOpacity="0.48" />
          <stop offset="0.45" stopColor="#7dd3fc" stopOpacity="0.2" />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 0 L132 0 C96 14 70 30 50 50 C30 70 14 96 0 132 Z" fill={`url(#frost-grad-${corner})`} />
      {/* Delicate frost fern veins */}
      <g stroke="rgba(224, 242, 254, 0.55)" strokeLinecap="round">
        <path d="M4 4 C24 14, 42 28, 68 58" strokeWidth="1.2" />
        <path d="M22 14 L34 10 M34 24 L48 19 M46 36 L58 31 M28 20 L22 33 M40 31 L34 46" strokeWidth="0.95" />
        <path d="M4 4 C14 26, 22 46, 32 84" strokeWidth="1.1" />
        <path d="M12 24 L4 34 M18 40 L9 51 M23 56 L14 67 M16 32 L26 39 M22 48 L32 54" strokeWidth="0.9" />
        <path d="M4 4 C28 10, 52 16, 92 22" strokeWidth="1.1" />
        <path d="M26 8 L36 2 M44 12 L55 5 M62 16 L74 9 M38 11 L44 21 M56 15 L63 24" strokeWidth="0.9" />
      </g>
      <circle cx="28" cy="24" r="1.8" fill="#f8fafc" opacity="0.7" />
      <circle cx="52" cy="14" r="1.4" fill="#bae6fd" opacity="0.65" />
      <circle cx="16" cy="52" r="1.4" fill="#bae6fd" opacity="0.65" />
    </svg>
  );
}

function ChristmasTreeFigure({
  variant,
  lightMode,
  musicPlaying,
  burstId,
  modeToast,
  onCycleMode,
}: {
  variant: "left" | "right";
  lightMode: TreeLightMode;
  musicPlaying: boolean;
  burstId: number;
  modeToast: string | null;
  onCycleMode: () => void;
}) {
  const idPrefix = `tree-${variant}`;
  const delayOffset = variant === "right" ? 0.65 : 0;
  const tempoScale = musicPlaying ? 0.68 : 1.18;

  return (
    <div
      className={`festive-tree-stage is-${variant} is-mode-${lightMode} ${
        musicPlaying ? "is-music-playing" : "is-music-idle"
      }`}
    >
      <span className="festive-tree-aura" />

      {modeToast && (
        <span className="festive-tree-toast" role="status">
          {modeToast}
        </span>
      )}

      {burstId > 0 && (
        <div key={burstId} className="festive-tree-burst" aria-hidden="true">
          {STAR_BURST_VECTORS.map((vec) => (
            <span
              key={vec.id}
              className="festive-tree-burst-star"
              style={
                {
                  "--tx": vec.tx,
                  "--ty": vec.ty,
                  backgroundColor: vec.color,
                  boxShadow: `0 0 10px ${vec.color}`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onCycleMode}
        title={`Nhấn để đổi kiểu đèn cây thông (hiện tại: ${LIGHT_MODE_LABELS[lightMode]})`}
        aria-label={`Đổi kiểu nháy đèn cây thông Noel, hiện tại ${LIGHT_MODE_LABELS[lightMode]}`}
        className="festive-tree-trigger"
      >
        <svg
          viewBox="0 0 220 290"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="festive-tree-svg"
        >
          <defs>
            <linearGradient id={`${idPrefix}-foliage-dark`} x1="110" y1="36" x2="110" y2="245" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10b981" />
              <stop offset="0.48" stopColor="#047857" />
              <stop offset="1" stopColor="#064e3b" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-foliage-light`} x1="80" y1="45" x2="150" y2="235" gradientUnits="userSpaceOnUse">
              <stop stopColor="#34d399" stopOpacity="0.92" />
              <stop offset="0.55" stopColor="#059669" stopOpacity="0.95" />
              <stop offset="1" stopColor="#065f46" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-trunk`} x1="96" y1="238" x2="124" y2="274" gradientUnits="userSpaceOnUse">
              <stop stopColor="#92400e" />
              <stop offset="1" stopColor="#451a03" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-star-gold`} x1="94" y1="12" x2="126" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fef9c3" />
              <stop offset="0.5" stopColor="#fde047" />
              <stop offset="1" stopColor="#f59e0b" />
            </linearGradient>
            <radialGradient id={`${idPrefix}-star-halo`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 31) scale(28)">
              <stop stopColor="#fef08a" stopOpacity="0.85" />
              <stop offset="0.45" stopColor="#f59e0b" stopOpacity="0.32" />
              <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft snow mound under tree */}
          <ellipse cx="110" cy="272" rx="84" ry="12" fill="rgba(186, 230, 253, 0.18)" />
          <ellipse cx="110" cy="272" rx="60" ry="7" fill="rgba(224, 242, 254, 0.24)" />

          {/* Trunk */}
          <rect x="97" y="236" width="26" height="36" rx="5" fill={`url(#${idPrefix}-trunk)`} />

          {/* Tree layers (bottom to top) */}
          <path
            d="M110 148 L184 242 Q146 250 110 246 Q74 250 36 242 Z"
            fill={`url(#${idPrefix}-foliage-dark)`}
          />
          <path
            d="M110 108 L170 198 Q138 206 110 202 Q82 206 50 198 Z"
            fill={`url(#${idPrefix}-foliage-light)`}
          />
          <path
            d="M110 72 L156 152 Q132 160 110 156 Q88 160 64 152 Z"
            fill={`url(#${idPrefix}-foliage-dark)`}
          />
          <path
            d="M110 38 L142 108 Q126 114 110 111 Q94 114 78 108 Z"
            fill={`url(#${idPrefix}-foliage-light)`}
          />

          {/* Subtle snow trim on branches */}
          <path
            d="M80 107 Q95 113 110 109 Q125 113 140 107"
            stroke="rgba(224, 242, 254, 0.48)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M66 151 Q88 158 110 154 Q132 158 154 151"
            stroke="rgba(224, 242, 254, 0.42)"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <path
            d="M52 197 Q81 205 110 200 Q139 205 168 197"
            stroke="rgba(224, 242, 254, 0.36)"
            strokeWidth="2.9"
            strokeLinecap="round"
          />

          {/* Golden tinsel ribbons */}
          <path
            d="M89 96 Q112 107 134 94"
            stroke="rgba(253, 224, 71, 0.58)"
            strokeWidth="2"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />
          <path
            d="M73 140 Q110 156 149 136"
            stroke="rgba(253, 224, 71, 0.55)"
            strokeWidth="2.2"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />
          <path
            d="M58 185 Q110 205 164 180"
            stroke="rgba(253, 224, 71, 0.52)"
            strokeWidth="2.4"
            strokeDasharray="3 5"
            strokeLinecap="round"
          />
          <path
            d="M44 230 Q110 250 176 226"
            stroke="rgba(253, 224, 71, 0.48)"
            strokeWidth="2.5"
            strokeDasharray="4 5"
            strokeLinecap="round"
          />

          {/* Twinkling tree bulbs reacting to both lightMode & musicPlaying */}
          {TREE_BULBS.map((bulb, idx) => {
            const baseDelay = Number.parseFloat(bulb.delay);
            const baseDuration = Number.parseFloat(bulb.duration);
            const delay =
              lightMode === "chase"
                ? `${((idx * 0.11 + delayOffset * 0.4) * tempoScale).toFixed(2)}s`
                : `${(baseDelay + delayOffset).toFixed(2)}s`;
            const duration =
              lightMode === "chase"
                ? `${(1.35 * tempoScale).toFixed(2)}s`
                : lightMode === "sparkle"
                  ? `${(0.88 * tempoScale).toFixed(2)}s`
                  : `${(baseDuration * tempoScale).toFixed(2)}s`;

            return (
              <g key={`${idPrefix}-${bulb.id}`}>
                <circle
                  cx={bulb.cx}
                  cy={bulb.cy}
                  r={bulb.r * (musicPlaying ? 3.2 : 2.7)}
                  fill={bulb.color}
                  className="festive-bulb-halo"
                  style={{
                    animationDelay: delay,
                    animationDuration: duration,
                  }}
                />
                <circle
                  cx={bulb.cx}
                  cy={bulb.cy}
                  r={bulb.r}
                  fill={bulb.color}
                  className="festive-bulb-core"
                  style={{
                    animationDelay: delay,
                    animationDuration: duration,
                  }}
                />
                <circle
                  cx={bulb.cx - bulb.r * 0.28}
                  cy={bulb.cy - bulb.r * 0.28}
                  r={bulb.r * 0.34}
                  fill="#ffffff"
                  opacity="0.78"
                />
              </g>
            );
          })}

          {/* Glowing star on top */}
          <circle
            cx="110"
            cy="31"
            r="28"
            fill={`url(#${idPrefix}-star-halo)`}
            className="festive-tree-star-halo"
            style={{
              animationDelay: delayOffset ? "0.7s" : undefined,
              animationDuration: `${(2.2 * tempoScale).toFixed(2)}s`,
            }}
          />
          <path
            d="M110 12 L114.8 24.4 L128 25.2 L117.8 33.4 L121.1 46.2 L110 38.8 L98.9 46.2 L102.2 33.4 L92 25.2 L105.2 24.4 Z"
            fill={`url(#${idPrefix}-star-gold)`}
            className="festive-tree-star"
          />

          {/* Small gifts under the tree */}
          <g>
            <rect
              x="64"
              y="250"
              width="24"
              height="20"
              rx="3"
              fill={variant === "left" ? "#e11d48" : "#0284c7"}
            />
            <rect x="74" y="250" width="4" height="20" fill="#fde047" />
            <rect x="64" y="258" width="24" height="4" fill="#fde047" />
            <rect
              x="132"
              y="254"
              width="22"
              height="16"
              rx="3"
              fill={variant === "left" ? "#0284c7" : "#e11d48"}
            />
            <rect x="141" y="254" width="4" height="16" fill="#fef08a" />
            <rect x="132" y="260" width="22" height="3.5" fill="#fef08a" />
            <rect x="150" y="260" width="16" height="12" rx="2.5" fill="#d97706" />
            <rect x="156.5" y="260" width="3" height="12" fill="#fef9c3" />
          </g>
        </svg>
      </button>
    </div>
  );
}

export function ChristmasTreeOverlay({
  enabled,
  musicPlaying = false,
  sfxVolume = 0.36,
}: ChristmasTreeOverlayProps) {
  const [lightMode, setLightMode] = useState<TreeLightMode>("warm");
  const [leftBurstId, setLeftBurstId] = useState(0);
  const [rightBurstId, setRightBurstId] = useState(0);
  const [toastSide, setToastSide] = useState<"left" | "right" | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  if (!enabled) return null;

  const handleCycleMode = (side: "left" | "right") => {
    playFestiveBell(sfxVolume);
    setLightMode((current) => {
      const nextIndex =
        (LIGHT_MODE_CYCLE.indexOf(current) + 1) % LIGHT_MODE_CYCLE.length;
      return LIGHT_MODE_CYCLE[nextIndex];
    });
    if (side === "left") {
      setLeftBurstId((n) => n + 1);
    } else {
      setRightBurstId((n) => n + 1);
    }
    setToastSide(side);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastSide(null);
      toastTimerRef.current = null;
    }, 1800);
  };

  return (
    <div
      className={`festive-christmas-backdrop ${
        musicPlaying ? "is-music-playing" : "is-music-idle"
      }`}
    >
      {/* #1 Winter Aurora Borealis drifting softly across the upper sky */}
      <div aria-hidden="true" className="festive-aurora-layer">
        <span className="festive-aurora-ribbon is-one" />
        <span className="festive-aurora-ribbon is-two" />
        <span className="festive-aurora-ribbon is-three" />
      </div>

      {/* #4 Frosted Window Corners */}
      <div aria-hidden="true">
        <FrostCornerOrnament corner="tl" />
        <FrostCornerOrnament corner="tr" />
        <FrostCornerOrnament corner="bl" />
        <FrostCornerOrnament corner="br" />
      </div>

      {/* Soft ambient twinkling bokeh lights across the background */}
      <div aria-hidden="true" className="festive-ambient-lights">
        {AMBIENT_LIGHTS.map((light) => {
          const baseDur = Number.parseFloat(light.duration);
          const scaledDur = `${(baseDur * (musicPlaying ? 0.72 : 1.15)).toFixed(2)}s`;
          return (
            <span
              key={light.id}
              className="festive-ambient-dot"
              style={{
                left: light.left,
                top: light.top,
                width: `${light.size}px`,
                height: `${light.size}px`,
                backgroundColor: light.color,
                boxShadow: `0 0 ${light.size * (musicPlaying ? 3.8 : 2.8)}px ${light.size * 0.9}px ${light.color}`,
                animationDelay: light.delay,
                animationDuration: scaledDur,
              }}
            />
          );
        })}
      </div>

      {/* #5 & #6 Two interactive music-reactive Christmas trees flanking the main content area */}
      <ChristmasTreeFigure
        variant="left"
        lightMode={lightMode}
        musicPlaying={musicPlaying}
        burstId={leftBurstId}
        modeToast={toastSide === "left" ? LIGHT_MODE_LABELS[lightMode] : null}
        onCycleMode={() => handleCycleMode("left")}
      />
      <ChristmasTreeFigure
        variant="right"
        lightMode={lightMode}
        musicPlaying={musicPlaying}
        burstId={rightBurstId}
        modeToast={toastSide === "right" ? LIGHT_MODE_LABELS[lightMode] : null}
        onCycleMode={() => handleCycleMode("right")}
      />
    </div>
  );
}
