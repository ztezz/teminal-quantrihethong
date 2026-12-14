"use client";

interface ChristmasTreeOverlayProps {
  enabled: boolean;
  musicPlaying?: boolean;
}

interface TwinkleLight {
  id: string;
  left: string;
  top: string;
  size: number;
  color: string;
  delay: string;
  duration: string;
}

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

export function ChristmasTreeOverlay({
  enabled,
  musicPlaying = false,
}: ChristmasTreeOverlayProps) {
  if (!enabled) return null;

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
    </div>
  );
}
