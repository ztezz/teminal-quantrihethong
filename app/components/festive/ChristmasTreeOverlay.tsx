"use client";

interface ChristmasTreeOverlayProps {
  enabled: boolean;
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

interface TreeBulb {
  id: string;
  cx: number;
  cy: number;
  r: number;
  color: string;
  delay: string;
  duration: string;
}

interface FrostGlint {
  id: string;
  cx: number;
  cy: number;
  r: number;
  delay: string;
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

const FROST_GLINTS: FrostGlint[] = [
  { id: "f1", cx: 88, cy: 13, r: 2.2, delay: "0.2s" },
  { id: "f2", cx: 248, cy: 11, r: 1.8, delay: "1.1s" },
  { id: "f3", cx: 412, cy: 15, r: 2.1, delay: "0.6s" },
  { id: "f4", cx: 590, cy: 12, r: 2.4, delay: "1.7s" },
  { id: "f5", cx: 764, cy: 14, r: 1.9, delay: "0.9s" },
  { id: "f6", cx: 938, cy: 11, r: 2.3, delay: "1.4s" },
  { id: "f7", cx: 1118, cy: 15, r: 2.0, delay: "0.4s" },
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

function ChristmasTreeFigure({
  variant,
}: {
  variant: "left" | "right";
}) {
  const idPrefix = `tree-${variant}`;
  const delayOffset = variant === "right" ? 0.65 : 0;

  return (
    <div className={`festive-tree-stage is-${variant}`}>
      <span className="festive-tree-aura" />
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

        {/* Twinkling tree bulbs */}
        {TREE_BULBS.map((bulb) => {
          const baseDelay = Number.parseFloat(bulb.delay);
          const delay = `${(baseDelay + delayOffset).toFixed(2)}s`;
          return (
            <g key={`${idPrefix}-${bulb.id}`}>
              <circle
                cx={bulb.cx}
                cy={bulb.cy}
                r={bulb.r * 2.9}
                fill={bulb.color}
                className="festive-bulb-halo"
                style={{
                  animationDelay: delay,
                  animationDuration: bulb.duration,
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
                  animationDuration: bulb.duration,
                }}
              />
              <circle
                cx={bulb.cx - bulb.r * 0.28}
                cy={bulb.cy - bulb.r * 0.28}
                r={bulb.r * 0.34}
                fill="#ffffff"
                opacity="0.75"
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
          style={delayOffset ? { animationDelay: "0.7s" } : undefined}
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
    </div>
  );
}

export function ChristmasTreeOverlay({ enabled }: ChristmasTreeOverlayProps) {
  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="festive-christmas-backdrop">
      {/* Frosted snow drift & hanging icicles clinging to the top menu bar */}
      <svg
        viewBox="0 0 1200 44"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="festive-topbar-frost-svg"
      >
        <defs>
          <linearGradient id="festive-snow-crust" x1="0" y1="0" x2="0" y2="18" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f8fafc" stopOpacity="0.88" />
            <stop offset="0.55" stopColor="#e0f2fe" stopOpacity="0.72" />
            <stop offset="1" stopColor="#bae6fd" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="festive-icicle-grad" x1="0" y1="10" x2="0" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#e0f2fe" stopOpacity="0.8" />
            <stop offset="0.55" stopColor="#7dd3fc" stopOpacity="0.46" />
            <stop offset="1" stopColor="#38bdf8" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Accumulated snow drift along the top menu seam */}
        <path
          d="M0 9 Q45 2 92 10 Q145 17 204 8 Q265 1 325 11 Q385 18 446 9 Q512 2 574 11 Q635 17 696 8 Q760 1 826 11 Q890 17 954 9 Q1016 2 1078 10 Q1140 16 1200 8 L1200 15 Q1138 22 1076 15 Q1014 11 952 16 Q888 22 824 16 Q758 11 694 15 Q632 22 572 16 Q510 11 444 16 Q382 22 322 16 Q262 11 202 15 Q142 22 90 15 Q42 11 0 15 Z"
          fill="url(#festive-snow-crust)"
        />

        {/* Delicate translucent hanging icicles */}
        <path
          d="M52 13 L58 31 L63 14 Z M136 15 L140 27 L144 15 Z M222 13 L228 36 L234 14 Z M294 14 L298 25 L302 14 Z M372 15 L379 38 L385 15 Z M478 14 L483 28 L488 14 Z M548 15 L555 34 L561 15 Z M646 15 L651 29 L656 15 Z M734 13 L741 39 L747 14 Z M842 15 L847 26 L852 15 Z M916 14 L923 35 L929 14 Z M1024 13 L1029 28 L1034 13 Z M1098 15 L1105 37 L1111 15 Z M1164 13 L1169 25 L1174 13 Z"
          fill="url(#festive-icicle-grad)"
        />

        {/* Subtle icy crystal sparkles */}
        {FROST_GLINTS.map((glint) => (
          <circle
            key={glint.id}
            cx={glint.cx}
            cy={glint.cy}
            r={glint.r}
            fill="#ffffff"
            className="festive-frost-glint"
            style={{ animationDelay: glint.delay }}
          />
        ))}
      </svg>

      {/* Soft ambient twinkling bokeh lights across the background */}
      <div className="festive-ambient-lights">
        {AMBIENT_LIGHTS.map((light) => (
          <span
            key={light.id}
            className="festive-ambient-dot"
            style={{
              left: light.left,
              top: light.top,
              width: `${light.size}px`,
              height: `${light.size}px`,
              backgroundColor: light.color,
              boxShadow: `0 0 ${light.size * 3.2}px ${light.size * 0.9}px ${light.color}`,
              animationDelay: light.delay,
              animationDuration: light.duration,
            }}
          />
        ))}
      </div>

      {/* Two illuminated Christmas trees flanking the main content area */}
      <ChristmasTreeFigure variant="left" />
      <ChristmasTreeFigure variant="right" />
    </div>
  );
}
