"use client";

import type { SVGProps } from "react";

/** Delicate floral golden scrollwork flanking the Date Banner in both templates */
export function DateScrollFlourish({
  flip = false,
  className,
}: {
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 92 52"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <defs>
        <linearGradient id="tet-flourish-gold" x1="0" y1="0" x2="92" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff3b8" />
          <stop offset="52%" stopColor="#f0c862" />
          <stop offset="100%" stopColor="#c48a28" />
        </linearGradient>
      </defs>
      {/* Main sweeping S-vine */}
      <path
        d="M84 36 C68 38, 56 26, 42 22 C28 18, 17 24, 10 15 C6 10, 12 4, 18 7 C24 10, 21 17, 15 16"
        stroke="url(#tet-flourish-gold)"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Lower curling flourish */}
      <path
        d="M78 39 C64 46, 48 44, 34 36 C25 31, 18 33, 14 38 C11 42, 16 47, 21 44 C25 42, 23 37, 19 38"
        stroke="url(#tet-flourish-gold)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Upper small leaf & bud accents */}
      <path
        d="M52 24 C48 15, 52 8, 59 7 C57 14, 55 19, 52 24 Z"
        fill="url(#tet-flourish-gold)"
        opacity="0.88"
      />
      <path
        d="M36 21 C34 13, 39 7, 45 8 C42 13, 39 17, 36 21 Z"
        fill="url(#tet-flourish-gold)"
        opacity="0.8"
      />
      <path
        d="M62 34 C65 27, 72 24, 77 27 C72 30, 67 33, 62 34 Z"
        fill="url(#tet-flourish-gold)"
        opacity="0.82"
      />
      <circle cx="8" cy="24" r="2.2" fill="#ffe99c" />
      <circle cx="28" cy="11" r="1.7" fill="#f7d26a" />
      <circle cx="48" cy="43" r="1.6" fill="#f7d26a" />
    </svg>
  );
}

/** Symmetrical golden curly scrollwork flanking "Tết Đinh Mùi" in the Blue template */
export function BlueTitleFlourish({
  flip = false,
  className,
}: {
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 84 36"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <defs>
        <linearGradient id="tet-blue-scroll" x1="0" y1="18" x2="84" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c58f2f" />
          <stop offset="50%" stopColor="#f9db7f" />
          <stop offset="100%" stopColor="#fff4be" />
        </linearGradient>
      </defs>
      <path
        d="M78 18 C64 18, 56 8, 42 8 C30 8, 25 18, 16 18 C9 18, 5 12, 9 8 C13 4, 20 8, 17 13"
        stroke="url(#tet-blue-scroll)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M74 20 C61 20, 52 29, 39 29 C28 29, 24 22, 19 24 C15 26, 17 31, 22 30"
        stroke="url(#tet-blue-scroll)"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="44" cy="18" r="2.2" fill="#fff2b2" />
      <circle cx="64" cy="18" r="1.5" fill="#f5cc63" />
    </svg>
  );
}

/** Delicate radial golden firework burst SVG (for ambient red backdrop & blue title flanks) */
export function FireworkBurstSvg({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const angle = (i * 360) / 16;
    const isLong = i % 2 === 0;
    return { angle, r1: isLong ? 12 : 16, r2: isLong ? 46 : 34 };
  });

  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className={className} {...props}>
      <defs>
        <radialGradient id="tet-fw-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#fde047" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="16" fill="url(#tet-fw-core)" />
      {rays.map(({ angle, r1, r2 }, idx) => {
        const rad = (angle * Math.PI) / 180;
        const x1 = 50 + Math.cos(rad) * r1;
        const y1 = 50 + Math.sin(rad) * r1;
        const x2 = 50 + Math.cos(rad) * r2;
        const y2 = 50 + Math.sin(rad) * r2;
        const tipX = 50 + Math.cos(rad) * (r2 + 3.5);
        const tipY = 50 + Math.sin(rad) * (r2 + 3.5);
        return (
          <g key={idx}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fcd34d"
              strokeWidth={idx % 2 === 0 ? "1.35" : "0.95"}
              strokeLinecap="round"
              opacity={idx % 2 === 0 ? "0.92" : "0.72"}
            />
            <circle cx={tipX} cy={tipY} r={idx % 2 === 0 ? "1.4" : "1"} fill="#fff4bd" opacity="0.9" />
          </g>
        );
      })}
    </svg>
  );
}

/** Tiny glowing golden lantern + miniature firework spark beside "ĐỒNG HỒ ĐẾM NGƯỢC TẾT 2027" */
export function MiniLanternSparkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 46 54" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="mini-l-glow" cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor="#fffef0" />
          <stop offset="48%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      {/* Mini starburst behind top of lantern */}
      <g stroke="#fde68a" strokeWidth="1" strokeLinecap="round" opacity="0.72">
        <line x1="23" y1="2" x2="23" y2="11" />
        <line x1="12" y1="6" x2="18" y2="13" />
        <line x1="34" y1="6" x2="28" y2="13" />
        <line x1="8" y1="15" x2="15" y2="18" />
        <line x1="38" y1="15" x2="31" y2="18" />
      </g>
      {/* Hanging string */}
      <line x1="23" y1="10" x2="23" y2="16" stroke="#fde68a" strokeWidth="1.2" />
      {/* Gold top cap */}
      <rect x="19" y="16" width="8" height="2.4" rx="1" fill="#eab308" />
      {/* Glowing ribbed lantern body */}
      <ellipse cx="23" cy="25.5" rx="9" ry="7.6" fill="url(#mini-l-glow)" />
      <path d="M19.5 18.4 C17.5 23, 17.5 28, 19.5 32.6" stroke="#b45309" strokeWidth="0.7" opacity="0.65" />
      <path d="M26.5 18.4 C28.5 23, 28.5 28, 26.5 32.6" stroke="#b45309" strokeWidth="0.7" opacity="0.65" />
      <line x1="23" y1="18" x2="23" y2="33" stroke="#b45309" strokeWidth="0.7" opacity="0.55" />
      {/* Gold bottom cap + tassel */}
      <rect x="19.5" y="32.8" width="7" height="2.2" rx="1" fill="#eab308" />
      <line x1="23" y1="35" x2="23" y2="49" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="21.4" y1="39" x2="20.8" y2="47.5" stroke="#fcd34d" strokeWidth="0.9" strokeLinecap="round" />
      <line x1="24.6" y1="39" x2="25.2" y2="47.5" stroke="#fcd34d" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}

/** Traditional red lucky knot (Nút thắt đồng tâm) + tassel hanging from the Hoa Mai branch */
export function RedLuckyKnotSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 150" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="knot-red" x1="30" y1="0" x2="30" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="knot-gold" x1="22" y1="0" x2="38" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* Top hanging cord */}
      <line x1="30" y1="0" x2="30" y2="28" stroke="#f59e0b" strokeWidth="1.8" />
      {/* Gold bead */}
      <circle cx="30" cy="30" r="3.6" fill="url(#knot-gold)" />
      {/* Diamond lucky knot loops */}
      <g stroke="url(#knot-red)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 35 L45 50 L30 65 L15 50 Z" fill="rgba(185, 28, 28, 0.35)" />
        <path d="M30 41 L39 50 L30 59 L21 50 Z" />
        <circle cx="13" cy="50" r="4.5" />
        <circle cx="47" cy="50" r="4.5" />
        <circle cx="30" cy="34" r="3.5" />
        <circle cx="30" cy="66" r="3.5" />
      </g>
      {/* Center gold jewel */}
      <circle cx="30" cy="50" r="3.2" fill="url(#knot-gold)" />
      {/* Lower gold collar */}
      <circle cx="30" cy="74" r="3.5" fill="url(#knot-gold)" />
      <rect x="25.5" y="79" width="9" height="5" rx="2" fill="url(#knot-gold)" />
      {/* Flowing red silk tassel */}
      <path d="M26 84 L22.5 142" stroke="#dc2626" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M28 84 L26.5 145" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M30 84 L30 146" stroke="#b91c1c" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M32 84 L33.5 145" stroke="#ef4444" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M34 84 L37.5 142" stroke="#dc2626" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

/** Glowing translucent amber paper Sky Lantern (Đèn trời) for floating upward in Red theme */
export function SkyLanternSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 82" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="sky-l-body" cx="50%" cy="64%" r="54%">
          <stop offset="0%" stopColor="#fffef2" />
          <stop offset="32%" stopColor="#fde047" />
          <stop offset="72%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#dc2626" stopOpacity="0.92" />
        </radialGradient>
        <radialGradient id="sky-l-flame" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#fef08a" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Lantern body silhouette */}
      <path
        d="M14 14 C18 6, 46 6, 50 14 L54 46 C53 58, 46 67, 42 70 L22 70 C18 67, 11 58, 10 46 Z"
        fill="url(#sky-l-body)"
      />
      {/* Subtle paper fold ribs */}
      <path d="M24 10 C21 30, 21 52, 25 69" stroke="rgba(180, 50, 10, 0.35)" strokeWidth="1.2" />
      <path d="M40 10 C43 30, 43 52, 39 69" stroke="rgba(180, 50, 10, 0.35)" strokeWidth="1.2" />
      {/* Rim & inner glowing candle */}
      <ellipse cx="32" cy="69" rx="10" ry="3.2" fill="#9a3412" opacity="0.65" />
      <circle cx="32" cy="63" r="10" fill="url(#sky-l-flame)" />
      <ellipse cx="32" cy="65" rx="3.4" ry="5" fill="#fffbeb" />
    </svg>
  );
}
