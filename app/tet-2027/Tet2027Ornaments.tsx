"use client";

import { useId, type SVGProps } from "react";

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

/** Traditional golden auspicious cloud + soaring spring swallow flanking "TẾT ĐINH MÙI" in the Red template */
export function RedTitleFlankSvg({
  flip = false,
  className,
}: {
  flip?: boolean;
  className?: string;
}) {
  const uid = useId();
  const cloudGoldId = `${uid}-cloud-gold`;
  const birdGoldId = `${uid}-bird-gold`;
  const birdShineId = `${uid}-bird-shine`;

  return (
    <svg
      viewBox="0 0 144 62"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <defs>
        <linearGradient id={cloudGoldId} x1="4" y1="14" x2="64" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff4bd" />
          <stop offset="50%" stopColor="#f2c35a" />
          <stop offset="100%" stopColor="#c48222" />
        </linearGradient>
        <linearGradient id={birdGoldId} x1="72" y1="4" x2="136" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff7c9" />
          <stop offset="45%" stopColor="#f4c75c" />
          <stop offset="100%" stopColor="#c37f20" />
        </linearGradient>
        <linearGradient id={birdShineId} x1="96" y1="24" x2="134" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffbe0" />
          <stop offset="65%" stopColor="#f8d679" />
          <stop offset="100%" stopColor="#d5942d" />
        </linearGradient>
      </defs>

      {/* 1. Auspicious Vietnamese Golden Cloud (Mây cát tường) */}
      <g>
        <path
          d="M11 45 C5 45, 3 38.5, 8 35.5 C10.5 34, 13.5 34.5, 15.5 36 C15 30.5, 19.5 26, 25 26.5 C26.8 19.5, 34 15, 41.5 16.5 C47.5 17.8, 51.5 22.8, 51.2 28.2 C55.5 27.6, 59.8 30.2, 60.4 34.4 C61 38.4, 58.2 42, 54.4 42.6 C56.8 45.2, 55.2 49.4, 51.4 49.6 C46.5 49.8, 43.2 47.4, 39.2 47.2 C34.2 47, 30.4 49.6, 24.5 49.4 C18.5 49.2, 14.5 45, 11 45 Z"
          fill="rgba(136, 16, 20, 0.48)"
          stroke={`url(#${cloudGoldId})`}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Inner cloud spirals & embossed gold linework */}
        <path
          d="M16.5 41.8 C12.5 41.8, 12 37.2, 15.8 36.8 C18.8 36.5, 20.2 39.2, 18.4 40.6"
          stroke={`url(#${cloudGoldId})`}
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        <path
          d="M24.2 35.5 C22.5 30.8, 27 27.2, 31.2 29.5 C33.8 31, 33.2 34.8, 30.2 35.2 C28.2 35.4, 27.2 33.6, 28.4 32.4"
          stroke={`url(#${cloudGoldId})`}
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <path
          d="M34.5 24.6 C36 19.8, 43.2 19.2, 46 23.8 C47.8 26.8, 45.2 30.6, 41.6 29.8 C39.4 29.3, 39 26.6, 41 25.8"
          stroke={`url(#${cloudGoldId})`}
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <path
          d="M47.5 36.2 C51.5 34.5, 55.8 36.8, 54.6 40.4 C53.6 43.2, 49.2 43.6, 47.8 41.2"
          stroke={`url(#${cloudGoldId})`}
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        <path
          d="M22.5 44.8 C28.5 43.2, 36.5 42.8, 44.5 44.8"
          stroke={`url(#${cloudGoldId})`}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.9"
        />
      </g>

      {/* 2. Soaring Golden Spring Swallow (Chim én mùa xuân) */}
      <g>
        {/* Forked tail feathers trailing left */}
        <path
          d="M101 37.5 C91 41.5, 79 44.5, 67 48.2 C76.5 47.5, 86.5 45.8, 97.5 41.8 Z"
          fill={`url(#${birdGoldId})`}
          opacity="0.92"
        />
        <path
          d="M98.5 39.2 C89.5 45.5, 79.5 51.5, 69 57 C79.5 53.5, 91.5 49, 102.5 42.5 Z"
          fill={`url(#${birdGoldId})`}
        />

        {/* Far / upper sweeping wing */}
        <path
          d="M114.5 29.5 C107.5 18.5, 98 10, 88.5 5.2 C91.8 14.2, 95.8 22.8, 103.5 31.2 Z"
          fill={`url(#${birdGoldId})`}
        />
        {/* Near / foreground graceful wing */}
        <path
          d="M110.5 31.5 C99 23.8, 84.5 18.2, 71.2 15.5 C79.2 24, 90.2 31.2, 104.5 35.8 Z"
          fill={`url(#${birdShineId})`}
        />
        {/* Delicate wing feather accents */}
        <path
          d="M78 19.2 C88 23.2, 97.5 27.6, 105.5 32.5"
          stroke="#9a5b10"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M93.5 11.2 C98.5 17.4, 103.5 23.6, 109.2 29.4"
          stroke="#9a5b10"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.5"
        />

        {/* Sleek swallow body, chest & head facing inward toward text */}
        <path
          d="M97.5 39.2 C104.5 33.2, 113.5 28.2, 122.2 27.6 C126.4 27.3, 129.8 28.8, 132.4 31.2 L138.8 31.6 L133.4 34.4 C131.6 38.6, 126.2 42.4, 118.4 43.2 C110.6 44, 103.2 42.4, 97.5 39.2 Z"
          fill={`url(#${birdShineId})`}
        />
        {/* Lower belly shading */}
        <path
          d="M101 40.2 C109 42.8, 119.5 42.6, 127.8 38.2 C121.8 41.2, 112.5 41.8, 103.2 39.6 Z"
          fill="#b9741b"
          opacity="0.55"
        />
        {/* Crisp eye dot */}
        <circle cx="128.4" cy="31.2" r="1.15" fill="#6b1014" />
      </g>
    </svg>
  );
}

/** Delicate cream-gold auspicious mini cloud flanking the horizontal Tết greeting scroll */
export function GreetingMiniCloudSvg({
  flip = false,
  className,
}: {
  flip?: boolean;
  className?: string;
}) {
  const uid = useId();
  const fillId = `${uid}-mini-cloud-fill`;
  const strokeId = `${uid}-mini-cloud-stroke`;

  return (
    <svg
      viewBox="0 0 64 30"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <defs>
        <linearGradient id={fillId} x1="32" y1="2" x2="32" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff9df" />
          <stop offset="55%" stopColor="#f8df9c" />
          <stop offset="100%" stopColor="#d8a247" />
        </linearGradient>
        <linearGradient id={strokeId} x1="0" y1="15" x2="64" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a16207" />
          <stop offset="50%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <path
        d="M6 23 C12 22.8, 14.5 18, 19.5 17.5 C20.5 12.2, 25.5 8.5, 31.5 9.2 C35.5 4.2, 43.5 4.8, 46.2 10.6 C50.5 10.2, 54.8 13.2, 55.2 17.4 C58.2 17.8, 60.5 20, 61.5 22.8 C53.5 24.4, 43.5 25.2, 33 25 C22.5 24.8, 12.5 24.5, 6 23 Z"
        fill={`url(#${fillId})`}
        stroke={`url(#${strokeId})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 19.2 C25.2 15.8, 29.8 14.8, 31.8 17.2 C33 18.6, 31.6 20.6, 29.8 20.2"
        stroke="#b4741a"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M37.5 15.2 C39.2 12.2, 44.2 12.5, 45.2 15.6 C45.8 17.6, 43.6 19.2, 41.8 18.5"
        stroke="#b4741a"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}
