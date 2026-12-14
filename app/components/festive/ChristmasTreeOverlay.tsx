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

interface GarlandBulb {
  id: string;
  x: number;
  y: number;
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

const AMBIENT_LIGHTS: TwinkleLight[] = [
  { id: "a1", left: "6%", top: "14%", size: 5, color: "#fde047", delay: "0s", duration: "2.8s" },
  { id: "a2", left: "15%", top: "28%", size: 4, color: "#38bdf8", delay: "0.7s", duration: "3.4s" },
  { id: "a3", left: "24%", top: "10%", size: 4, color: "#fb7185", delay: "1.3s", duration: "2.5s" },
  { id: "a4", left: "36%", top: "18%", size: 5, color: "#34d399", delay: "0.4s", duration: "3.1s" },
  { id: "a5", left: "48%", top: "9%", size: 4, color: "#fde047", delay: "1.9s", duration: "2.9s" },
  { id: "a6", left: "61%", top: "16%", size: 5, color: "#fb923c", delay: "0.9s", duration: "3.3s" },
  { id: "a7", left: "73%", top: "11%", size: 4, color: "#38bdf8", delay: "1.5s", duration: "2.6s" },
  { id: "a8", left: "84%", top: "22%", size: 5, color: "#fb7185", delay: "0.2s", duration: "3.0s" },
  { id: "a9", left: "93%", top: "14%", size: 4, color: "#fde047", delay: "1.1s", duration: "2.7s" },
  { id: "a10", left: "10%", top: "52%", size: 4, color: "#34d399", delay: "1.7s", duration: "3.5s" },
  { id: "a11", left: "28%", top: "44%", size: 3.5, color: "#fde047", delay: "0.5s", duration: "3.2s" },
  { id: "a12", left: "78%", top: "42%", size: 4, color: "#38bdf8", delay: "2.1s", duration: "2.9s" },
  { id: "a13", left: "91%", top: "56%", size: 4.5, color: "#fb923c", delay: "0.8s", duration: "3.1s" },
  { id: "a14", left: "22%", top: "74%", size: 4, color: "#fb7185", delay: "1.4s", duration: "2.8s" },
  { id: "a15", left: "66%", top: "78%", size: 4, color: "#34d399", delay: "0.3s", duration: "3.6s" },
  { id: "a16", left: "86%", top: "76%", size: 5, color: "#fde047", delay: "1.8s", duration: "2.6s" },
];

const GARLAND_BULBS: GarlandBulb[] = [
  { id: "g1", x: 45, y: 19, color: "#fb7185", delay: "0s", duration: "1.9s" },
  { id: "g2", x: 115, y: 31, color: "#fde047", delay: "0.4s", duration: "2.2s" },
  { id: "g3", x: 188, y: 24, color: "#34d399", delay: "0.8s", duration: "1.8s" },
  { id: "g4", x: 262, y: 14, color: "#38bdf8", delay: "1.2s", duration: "2.4s" },
  { id: "g5", x: 338, y: 28, color: "#fb923c", delay: "0.2s", duration: "2.0s" },
  { id: "g6", x: 416, y: 34, color: "#fb7185", delay: "0.9s", duration: "2.3s" },
  { id: "g7", x: 492, y: 21, color: "#fde047", delay: "1.5s", duration: "1.9s" },
  { id: "g8", x: 568, y: 15, color: "#34d399", delay: "0.6s", duration: "2.1s" },
  { id: "g9", x: 646, y: 30, color: "#38bdf8", delay: "1.1s", duration: "2.5s" },
  { id: "g10", x: 724, y: 33, color: "#fb923c", delay: "0.3s", duration: "1.8s" },
  { id: "g11", x: 800, y: 20, color: "#fb7185", delay: "1.3s", duration: "2.2s" },
  { id: "g12", x: 876, y: 16, color: "#fde047", delay: "0.7s", duration: "2.0s" },
  { id: "g13", x: 954, y: 30, color: "#34d399", delay: "1.6s", duration: "2.3s" },
  { id: "g14", x: 1032, y: 32, color: "#38bdf8", delay: "0.5s", duration: "1.9s" },
  { id: "g15", x: 1110, y: 21, color: "#fb923c", delay: "1.0s", duration: "2.4s" },
  { id: "g16", x: 1168, y: 15, color: "#fb7185", delay: "1.4s", duration: "2.1s" },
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

export function ChristmasTreeOverlay({ enabled }: ChristmasTreeOverlayProps) {
  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="festive-christmas-backdrop">
      {/* Top fairy light garland */}
      <svg
        viewBox="0 0 1200 56"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="festive-garland-svg"
      >
        <path
          d="M0 8 Q125 46 250 12 T500 18 T750 28 T1000 30 T1200 10"
          stroke="rgba(148, 163, 184, 0.34)"
          strokeWidth="1.6"
        />
        {GARLAND_BULBS.map((bulb) => (
          <g key={bulb.id}>
            <circle
              cx={bulb.x}
              cy={bulb.y}
              r="10"
              fill={bulb.color}
              className="festive-bulb-halo"
              style={{
                animationDelay: bulb.delay,
                animationDuration: bulb.duration,
              }}
            />
            <rect
              x={bulb.x - 1.6}
              y={bulb.y - 6}
              width="3.2"
              height="3.6"
              rx="0.8"
              fill="#475569"
            />
            <circle
              cx={bulb.x}
              cy={bulb.y}
              r="3.4"
              fill={bulb.color}
              className="festive-bulb-core"
              style={{
                animationDelay: bulb.delay,
                animationDuration: bulb.duration,
              }}
            />
          </g>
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

      {/* Illuminated Christmas tree in the bottom-left corner */}
      <div className="festive-tree-stage">
        <span className="festive-tree-aura" />
        <svg
          viewBox="0 0 220 290"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="festive-tree-svg"
        >
          <defs>
            <linearGradient id="tree-foliage-dark" x1="110" y1="36" x2="110" y2="245" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10b981" />
              <stop offset="0.48" stopColor="#047857" />
              <stop offset="1" stopColor="#064e3b" />
            </linearGradient>
            <linearGradient id="tree-foliage-light" x1="80" y1="45" x2="150" y2="235" gradientUnits="userSpaceOnUse">
              <stop stopColor="#34d399" stopOpacity="0.92" />
              <stop offset="0.55" stopColor="#059669" stopOpacity="0.95" />
              <stop offset="1" stopColor="#065f46" />
            </linearGradient>
            <linearGradient id="tree-trunk" x1="96" y1="238" x2="124" y2="274" gradientUnits="userSpaceOnUse">
              <stop stopColor="#92400e" />
              <stop offset="1" stopColor="#451a03" />
            </linearGradient>
            <linearGradient id="tree-star-gold" x1="94" y1="12" x2="126" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fef9c3" />
              <stop offset="0.5" stopColor="#fde047" />
              <stop offset="1" stopColor="#f59e0b" />
            </linearGradient>
            <radialGradient id="tree-star-halo" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 31) scale(28)">
              <stop stopColor="#fef08a" stopOpacity="0.85" />
              <stop offset="0.45" stopColor="#f59e0b" stopOpacity="0.32" />
              <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft snow mound under tree */}
          <ellipse cx="110" cy="272" rx="84" ry="12" fill="rgba(186, 230, 253, 0.18)" />
          <ellipse cx="110" cy="272" rx="60" ry="7" fill="rgba(224, 242, 254, 0.22)" />

          {/* Trunk */}
          <rect x="97" y="236" width="26" height="36" rx="5" fill="url(#tree-trunk)" />

          {/* Tree layers (bottom to top) */}
          <path
            d="M110 148 L184 242 Q146 250 110 246 Q74 250 36 242 Z"
            fill="url(#tree-foliage-dark)"
          />
          <path
            d="M110 108 L170 198 Q138 206 110 202 Q82 206 50 198 Z"
            fill="url(#tree-foliage-light)"
          />
          <path
            d="M110 72 L156 152 Q132 160 110 156 Q88 160 64 152 Z"
            fill="url(#tree-foliage-dark)"
          />
          <path
            d="M110 38 L142 108 Q126 114 110 111 Q94 114 78 108 Z"
            fill="url(#tree-foliage-light)"
          />

          {/* Subtle snow trim on branches */}
          <path
            d="M80 107 Q95 113 110 109 Q125 113 140 107"
            stroke="rgba(224, 242, 254, 0.42)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M66 151 Q88 158 110 154 Q132 158 154 151"
            stroke="rgba(224, 242, 254, 0.36)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M52 197 Q81 205 110 200 Q139 205 168 197"
            stroke="rgba(224, 242, 254, 0.32)"
            strokeWidth="2.8"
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
          {TREE_BULBS.map((bulb) => (
            <g key={bulb.id}>
              <circle
                cx={bulb.cx}
                cy={bulb.cy}
                r={bulb.r * 2.9}
                fill={bulb.color}
                className="festive-bulb-halo"
                style={{
                  animationDelay: bulb.delay,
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
                  animationDelay: bulb.delay,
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
          ))}

          {/* Glowing star on top */}
          <circle cx="110" cy="31" r="28" fill="url(#tree-star-halo)" className="festive-tree-star-halo" />
          <path
            d="M110 12 L114.8 24.4 L128 25.2 L117.8 33.4 L121.1 46.2 L110 38.8 L98.9 46.2 L102.2 33.4 L92 25.2 L105.2 24.4 Z"
            fill="url(#tree-star-gold)"
            className="festive-tree-star"
          />

          {/* Small gifts under the tree */}
          <g>
            <rect x="64" y="250" width="24" height="20" rx="3" fill="#e11d48" />
            <rect x="74" y="250" width="4" height="20" fill="#fde047" />
            <rect x="64" y="258" width="24" height="4" fill="#fde047" />
            <rect x="132" y="254" width="22" height="16" rx="3" fill="#0284c7" />
            <rect x="141" y="254" width="4" height="16" fill="#fef08a" />
            <rect x="132" y="260" width="22" height="3.5" fill="#fef08a" />
            <rect x="150" y="260" width="16" height="12" rx="2.5" fill="#d97706" />
            <rect x="156.5" y="260" width="3" height="12" fill="#fef9c3" />
          </g>
        </svg>
      </div>
    </div>
  );
}
