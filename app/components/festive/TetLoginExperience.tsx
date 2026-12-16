"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { getFestivePreferences } from "@/lib/client/festive-preferences";
import { playNewYearChime } from "@/lib/client/festive-sfx";
import { TET_CELEBRATE_EVENT, TET_WISHES } from "./NewYearDecorOverlay";

interface FestoonLanternSpec {
  id: string;
  /** X anchor percentage inside the 390x260 side garland container */
  x: string;
  /** Y anchor percentage right on the curved golden festoon cord */
  y: string;
  /** Lantern width percentage inside the 390x260 side garland container */
  width: string;
  /** Pendulum swing amplitude in degrees */
  deg: string;
  /** Pendulum period */
  dur: string;
  /** Staggered negative animation delay for natural spring-breeze ripple */
  delay: string;
  /** Tassel lagged secondary swing delay */
  tasselDelay: string;
  /** Hide inner-most lantern on very narrow viewports */
  inner?: boolean;
}

const LEFT_FESTOON_LANTERNS: FestoonLanternSpec[] = [
  { id: "l1", x: "13.5%", y: "22.2%", width: "26.5%", deg: "4.8deg", dur: "5.4s", delay: "-0.4s", tasselDelay: "-0.85s" },
  { id: "l2", x: "36.2%", y: "18.6%", width: "22.6%", deg: "5.6deg", dur: "4.8s", delay: "-1.9s", tasselDelay: "-2.32s" },
  { id: "l3", x: "58.2%", y: "10.6%", width: "18.8%", deg: "6.4deg", dur: "4.4s", delay: "-3.1s", tasselDelay: "-3.48s" },
  { id: "l4", x: "76.8%", y: "1.4%", width: "14.8%", deg: "7.0deg", dur: "4.1s", delay: "-1.1s", tasselDelay: "-1.45s", inner: true },
];

const RIGHT_FESTOON_LANTERNS: FestoonLanternSpec[] = [
  { id: "r4", x: "23.2%", y: "1.4%", width: "14.8%", deg: "6.8deg", dur: "4.3s", delay: "-2.4s", tasselDelay: "-2.76s", inner: true },
  { id: "r3", x: "41.8%", y: "10.6%", width: "18.8%", deg: "6.1deg", dur: "4.7s", delay: "-0.7s", tasselDelay: "-1.08s" },
  { id: "r2", x: "63.8%", y: "18.6%", width: "22.6%", deg: "5.4deg", dur: "5.1s", delay: "-3.3s", tasselDelay: "-3.72s" },
  { id: "r1", x: "86.5%", y: "22.2%", width: "26.5%", deg: "4.6deg", dur: "5.7s", delay: "-1.5s", tasselDelay: "-1.95s" },
];

function FestoonLanternString({ side }: { side: "left" | "right" }) {
  const lanterns = side === "left" ? LEFT_FESTOON_LANTERNS : RIGHT_FESTOON_LANTERNS;
  const cordPath = side === "left" ? "M -6 52 Q 160 62 318 -4" : "M 396 52 Q 230 62 72 -4";
  const gradId = `tet-festoon-cord-${side}`;

  return (
    <div className={`tet-login-festoon is-${side}`} aria-hidden="true">
      <svg viewBox="0 0 390 235" fill="none" className="tet-login-festoon-cord">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="390" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="48%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>
        </defs>
        <path
          d={cordPath}
          stroke="rgba(42, 8, 12, 0.45)"
          strokeWidth="3.2"
          strokeLinecap="round"
          transform="translate(0 1.8)"
        />
        <path
          d={cordPath}
          stroke={`url(#${gradId})`}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>

      {lanterns.map((item) => (
        <div
          key={item.id}
          className={`tet-login-hanging-anchor ${item.inner ? "is-inner" : ""}`}
          style={
            {
              left: item.x,
              top: item.y,
              width: item.width,
            } as CSSProperties
          }
        >
          <div
            className="tet-login-lantern-pendulum"
            style={
              {
                "--sway-deg": item.deg,
                "--sway-dur": item.dur,
                "--sway-delay": item.delay,
              } as CSSProperties
            }
          >
            <span className="tet-login-lantern-glow" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/login-lantern-body.webp"
              alt=""
              draggable={false}
              className="tet-login-lantern-layer is-body"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/login-lantern-tassel.webp"
              alt=""
              draggable={false}
              className="tet-login-lantern-layer is-tassel"
              style={
                {
                  "--tassel-deg": item.deg,
                  "--sway-dur": item.dur,
                  "--tassel-delay": item.tasselDelay,
                } as CSSProperties
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
}

interface DriftingCloudSpec {
  id: string;
  variant: 1 | 2;
  top: string;
  width: string;
  opacity: number;
  dur: string;
  delay: string;
  bobDur: string;
  reverse?: boolean;
}

const DRIFTING_CLOUDS: DriftingCloudSpec[] = [
  { id: "c1", variant: 1, top: "8.5%", width: "clamp(84px, 8.8vw, 132px)", opacity: 0.9, dur: "46s", delay: "-13s", bobDur: "6.4s" },
  { id: "c2", variant: 2, top: "12.5%", width: "clamp(74px, 7.6vw, 114px)", opacity: 0.85, dur: "54s", delay: "-37s", bobDur: "7.2s" },
  { id: "c3", variant: 1, top: "34%", width: "clamp(78px, 8.0vw, 120px)", opacity: 0.72, dur: "62s", delay: "-5s", bobDur: "7.8s", reverse: true },
  { id: "c4", variant: 2, top: "24%", width: "clamp(64px, 6.2vw, 94px)", opacity: 0.62, dur: "58s", delay: "-26s", bobDur: "6.8s" },
  { id: "c5", variant: 1, top: "79%", width: "clamp(96px, 10.5vw, 152px)", opacity: 0.56, dur: "68s", delay: "-19s", bobDur: "8.4s" },
  { id: "c6", variant: 2, top: "84%", width: "clamp(88px, 9.4vw, 138px)", opacity: 0.52, dur: "60s", delay: "-46s", bobDur: "7.6s", reverse: true },
];

/**
 * Full-viewport hand-painted Vietnamese Lunar New Year (Tết) night/spring backdrop
 * with drifting auspicious clouds, 8 gently swaying hanging red silk lanterns,
 * and swaying blooming Hoa Mai & Hoa Đào side branches.
 * Hidden via CSS unless html[data-festive-theme="new-year"] is active.
 */
export function TetLoginBackdrop() {
  return (
    <div className="tet-login-backdrop" aria-hidden="true">
      <div className="tet-login-painting" />

      {/* Gently Drifting Traditional Vietnamese Auspicious Clouds (Mây Lành) */}
      <div className="tet-login-clouds">
        {DRIFTING_CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            className={`tet-login-cloud-track ${cloud.reverse ? "is-rtl" : "is-ltr"}`}
            style={
              {
                top: cloud.top,
                width: cloud.width,
                "--cloud-opacity": cloud.opacity,
                "--cloud-dur": cloud.dur,
                "--cloud-delay": cloud.delay,
              } as CSSProperties
            }
          >
            <span
              className={`tet-login-cloud-sprite is-v${cloud.variant}`}
              style={{ animationDuration: cloud.bobDur }}
            />
          </div>
        ))}
      </div>

      {/* Top-Left & Top-Right Swaying Festoon Lantern Strings */}
      <FestoonLanternString side="left" />
      <FestoonLanternString side="right" />

      {/* Mid-Left Swaying Hoa Mai Branch + Independently Swinging Lì Xì & Gold Coin */}
      <div className="tet-login-side-branch is-mai-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-left-branch.webp" alt="" draggable={false} className="tet-login-branch-layer is-stem" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-left-lixi.webp" alt="" draggable={false} className="tet-login-branch-layer is-mai-l-lixi" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-left-coin.webp" alt="" draggable={false} className="tet-login-branch-layer is-mai-l-coin" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-left-tassel.webp" alt="" draggable={false} className="tet-login-branch-layer is-mai-l-tassel" />
      </div>

      {/* Mid-Right Swaying Hoa Mai Branch + Independently Swinging Lì Xì & Gold Coin */}
      <div className="tet-login-side-branch is-mai-right">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-right-branch.webp" alt="" draggable={false} className="tet-login-branch-layer is-stem" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-right-coin.webp" alt="" draggable={false} className="tet-login-branch-layer is-mai-r-coin" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-right-lixi.webp" alt="" draggable={false} className="tet-login-branch-layer is-mai-r-lixi" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-mai-right-tassel.webp" alt="" draggable={false} className="tet-login-branch-layer is-mai-r-tassel" />
      </div>

      {/* Bottom-Left & Bottom-Right Swaying Blooming Hoa Đào Branches */}
      <div className="tet-login-side-branch is-dao-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-dao-left.webp" alt="" draggable={false} className="tet-login-branch-layer is-stem" />
      </div>
      <div className="tet-login-side-branch is-dao-right">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/login-dao-right.webp" alt="" draggable={false} className="tet-login-branch-layer is-stem" />
      </div>

      <div className="tet-login-twinkles">
        <span className="tet-login-spark is-fw-main" />
        <span className="tet-login-spark is-fw-left" />
        <span className="tet-login-spark is-fw-right" />
        <span className="tet-login-spark is-s1" />
        <span className="tet-login-spark is-s2" />
        <span className="tet-login-spark is-s3" />
        <span className="tet-login-spark is-s4" />
        <span className="tet-login-spark is-s5" />
        <span className="tet-login-spark is-s6" />
      </div>
    </div>
  );
}

interface CoinSpark {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  kind: "coin" | "petal";
}

/**
 * Outer Tết frame around the split login card:
 * - Top-left & top-right blooming golden hoa mai corner garlands with hanging red lanterns & crimson lucky knot
 * - Interactive upper-right Lì Xì envelopes & glowing red silk lantern cluster (click for fortune wish & coin burst)
 * - Traditional Vietnamese golden corner fretwork (chữ Vạn / meander) at bottom-left & bottom-right corners
 */
export function TetLoginCardDecor() {
  const [popped, setPopped] = useState(false);
  const [burstCoins, setBurstCoins] = useState<CoinSpark[]>([]);
  const [activeWish, setActiveWish] = useState<{ id: number; text: string } | null>(null);
  const wishTimerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const wishSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      if (wishTimerRef.current !== null) window.clearTimeout(wishTimerRef.current);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const handleOpenLiXi = () => {
    const prefs = getFestivePreferences();
    playNewYearChime(prefs.volume);

    wishSeqRef.current += 1;
    const seq = wishSeqRef.current;
    const text = TET_WISHES[Math.floor(Math.random() * TET_WISHES.length)];
    setActiveWish({ id: seq, text });

    setPopped(true);
    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    popTimerRef.current = window.setTimeout(() => setPopped(false), 620);

    const nextCoins: CoinSpark[] = Array.from({ length: 8 }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / 8 + (Math.random() - 0.5) * 0.4;
      const dist = 46 + Math.random() * 44;
      return {
        id: seq * 100 + idx,
        dx: Math.round(Math.cos(angle) * dist),
        dy: Math.round(Math.sin(angle) * dist - 18),
        rot: Math.round((Math.random() - 0.5) * 180),
        kind: idx % 2 === 0 ? "coin" : "petal",
      };
    });
    setBurstCoins(nextCoins);
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setBurstCoins([]), 950);

    if (wishTimerRef.current !== null) window.clearTimeout(wishTimerRef.current);
    wishTimerRef.current = window.setTimeout(() => setActiveWish(null), 4800);

    window.dispatchEvent(new CustomEvent(TET_CELEBRATE_EVENT, { detail: { rockets: 3 } }));
  };

  return (
    <div className="tet-login-card-decor">
      {/* Top-Left Corner Hoa Mai Garland with Independently Swaying Mini Lanterns & Crimson Knot */}
      <div className="tet-login-garland is-left" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-branch.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-branch"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-lantern-lg.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-lantern-lg"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-lantern-sm.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-lantern-sm"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-knot.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-knot"
        />
      </div>

      {/* Top-Right Corner Hoa Mai Garland (mirrored, with independently swaying mini lanterns) */}
      <div className="tet-login-garland is-right" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-branch.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-branch"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-lantern-lg.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-lantern-lg is-phase-b"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-garland-lantern-sm.webp"
          alt=""
          draggable={false}
          className="tet-login-garland-layer is-lantern-sm is-phase-b"
        />
      </div>

      {/* Interactive Upper-Right Festive Lì Xì Envelopes & Glowing Red Lantern Cluster */}
      <button
        type="button"
        onClick={handleOpenLiXi}
        title="Nhấn vào bao lì xì để hái lộc & rút quẻ đầu xuân!"
        aria-label="Hái lộc đầu xuân từ bao lì xì Tết"
        className={`tet-login-lixi-scene ${popped ? "is-popped" : ""}`}
      >
        <span className="tet-login-lixi-aura" aria-hidden="true" />
        <span className="tet-login-lantern-pulse" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/login-lixi-cluster.webp"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="tet-login-lixi-img"
        />
        <span className="tet-login-lixi-glint is-g1" aria-hidden="true" />
        <span className="tet-login-lixi-glint is-g2" aria-hidden="true" />
        <span className="tet-login-lixi-glint is-g3" aria-hidden="true" />
        <span className="tet-login-lixi-hint" aria-hidden="true">Hái lộc</span>
        {burstCoins.map((item) => (
          <span
            key={item.id}
            aria-hidden="true"
            className={`tet-login-burst-particle is-${item.kind}`}
            style={
              {
                "--burst-x": `${item.dx}px`,
                "--burst-y": `${item.dy}px`,
                "--burst-rot": `${item.rot}deg`,
              } as CSSProperties
            }
          />
        ))}
      </button>

      {activeWish && (
        <button
          type="button"
          key={activeWish.id}
          role="status"
          onClick={() => setActiveWish(null)}
          className="tet-login-wish-toast"
        >
          <span className="text-base leading-none" aria-hidden="true">🧧</span>
          <span>{activeWish.text}</span>
        </button>
      )}

      {/* Traditional Vietnamese Golden Corner Fretwork — Bottom-Left */}
      <svg
        viewBox="0 0 42 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="tet-login-corner-fret is-bl"
      >
        <path
          d="M4 10 V34 Q4 38 8 38 H32 M11 21 V31 H21 V25 H15 V28 M24 38 V32 H30"
          stroke="url(#tet-fret-gold)"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="tet-fret-gold" x1="4" y1="10" x2="32" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fef08a" stopOpacity="0.72" />
          </linearGradient>
        </defs>
      </svg>

      {/* Traditional Vietnamese Golden Corner Fretwork — Bottom-Right */}
      <svg
        viewBox="0 0 42 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="tet-login-corner-fret is-br"
      >
        <path
          d="M38 10 V34 Q38 38 34 38 H10 M31 21 V31 H21 V25 H27 V28 M18 38 V32 H12"
          stroke="url(#tet-fret-gold-r)"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="tet-fret-gold-r" x1="38" y1="10" x2="10" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fef08a" stopOpacity="0.72" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * Crimson-and-gold geometric NodeShell knot emblem accented with a miniature hoa mai charm (for Tết mode).
 */
export function TetLoginBrandLogo() {
  return (
    <span className="tet-login-brand-emblem" aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7">
        <defs>
          <linearGradient id="ns-tet-knot" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="52%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path
          d="M18 4.5 L29.5 11.2 V24.8 L18 31.5 L6.5 24.8 V11.2 Z"
          stroke="url(#ns-tet-knot)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="rgba(245, 158, 11, 0.14)"
        />
        <path
          d="M18 9.2 L25.2 13.4 V22.6 L18 26.8 L10.8 22.6 V13.4 Z"
          stroke="#fde68a"
          strokeWidth="1.5"
          strokeLinejoin="round"
          opacity="0.88"
        />
        <path
          d="M18 4.5 V18 M29.5 11.2 L18 18 M6.5 11.2 L18 18 M18 18 V31.5"
          stroke="#fbbf24"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.76"
        />
        <circle cx="18" cy="18" r="2.6" fill="#fef9c3" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/brand-charm.webp"
        alt=""
        draggable={false}
        className="tet-login-brand-charm"
      />
    </span>
  );
}

/**
 * Ornate golden auspicious cloud/scroll filigree framing the "SYSTEM ONLINE" pill badge in Tết mode.
 */
export function TetLoginOnlineFrame() {
  return (
    <svg
      viewBox="0 0 192 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="tet-login-online-frame"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tet-online-gold" x1="0" y1="0" x2="192" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      {/* Left auspicious golden scroll */}
      <g stroke="url(#tet-online-gold)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M28 6 C14 6, 6 14, 6 23 C6 32, 14 40, 28 40" />
        <path d="M18 12 C11 10, 9 4, 15 3 C20 2, 23 6, 21 9" />
        <path d="M18 34 C11 36, 9 42, 15 43 C20 44, 23 40, 21 37" />
        <path d="M6 23 C2 23, 2 18, 6 18" opacity="0.82" />
      </g>
      <circle cx="12" cy="23" r="1.4" fill="#fef08a" />
      {/* Right auspicious golden scroll */}
      <g stroke="url(#tet-online-gold)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M164 6 C178 6, 186 14, 186 23 C186 32, 178 40, 164 40" />
        <path d="M174 12 C181 10, 183 4, 177 3 C172 2, 169 6, 171 9" />
        <path d="M174 34 C181 36, 183 42, 177 43 C172 44, 169 40, 171 37" />
        <path d="M186 23 C190 23, 190 18, 186 18" opacity="0.82" />
      </g>
      <circle cx="180" cy="23" r="1.4" fill="#fef08a" />
    </svg>
  );
}

/**
 * Delicate golden filigree scroll ornament with tiny hoa mai petals for the top-right corner of the terminal box.
 */
export function TetLoginTerminalFiligree() {
  return (
    <svg
      viewBox="0 0 116 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="tet-login-terminal-filigree"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tet-term-gold" x1="12" y1="6" x2="108" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
          <stop offset="52%" stopColor="#fbbf24" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.48" />
        </linearGradient>
      </defs>
      {/* Flowing golden scroll line along top and down right edge */}
      <path
        d="M8 14 H76 C88 14, 96 18, 98 28 V76"
        stroke="url(#tet-term-gold)"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M28 14 C36 8, 46 8, 52 14 C58 20, 68 18, 72 12 C76 6, 86 6, 90 14"
        stroke="url(#tet-term-gold)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M98 32 C104 38, 106 48, 98 54 C91 60, 92 68, 98 74"
        stroke="url(#tet-term-gold)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Corner 5-petal golden hoa mai filigree blossom */}
      <g transform="translate(88 22)">
        <circle cx="0" cy="-5.2" r="2.7" stroke="#fde68a" strokeWidth="1" fill="rgba(251, 191, 36, 0.22)" />
        <circle cx="4.9" cy="-1.6" r="2.7" stroke="#fde68a" strokeWidth="1" fill="rgba(251, 191, 36, 0.22)" />
        <circle cx="3" cy="4.2" r="2.7" stroke="#fde68a" strokeWidth="1" fill="rgba(251, 191, 36, 0.22)" />
        <circle cx="-3" cy="4.2" r="2.7" stroke="#fde68a" strokeWidth="1" fill="rgba(251, 191, 36, 0.22)" />
        <circle cx="-4.9" cy="-1.6" r="2.7" stroke="#fde68a" strokeWidth="1" fill="rgba(251, 191, 36, 0.22)" />
        <circle cx="0" cy="0" r="1.8" fill="#fef08a" />
      </g>
      {/* Accent golden dots */}
      <circle cx="64" cy="21" r="1.4" fill="#fde68a" opacity="0.85" />
      <circle cx="91" cy="46" r="1.3" fill="#fde68a" opacity="0.75" />
      <circle cx="98" cy="80" r="1.6" fill="#fbbf24" opacity="0.85" />
    </svg>
  );
}

/**
 * Glowing golden padlock (or 2FA shield) adorned with blooming yellow hoa mai blossoms for Tết mode.
 */
export function TetLoginAuthBadge({ twoFactor }: { twoFactor: boolean }) {
  return (
    <div className="tet-login-auth-emblem" aria-hidden="true">
      <span className="tet-login-auth-halo" />
      <span className="tet-login-auth-icon-core">
        {twoFactor ? (
          <ShieldCheck
            className="w-7 h-7 text-amber-100 drop-shadow-[0_2px_10px_rgba(251,191,36,0.62)]"
            strokeWidth={2}
          />
        ) : (
          <Lock
            className="w-7 h-7 text-amber-100 drop-shadow-[0_2px_10px_rgba(251,191,36,0.62)]"
            strokeWidth={2.1}
          />
        )}
      </span>
      {/* Blooming yellow hoa mai sprig nestled at bottom-right of the golden lock */}
      <svg viewBox="0 0 34 28" fill="none" className="tet-login-auth-mai">
        {/* Small branch & olive leaves */}
        <path d="M5 24 C12 20, 20 15, 29 9" stroke="#78350f" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M16 17 C20 11, 26 10, 29 12 C25 16, 20 18, 16 17 Z" fill="#65a30d" stroke="#3f6212" strokeWidth="0.7" />
        <path d="M13 21 C8 23, 4 21, 3 18 C7 17, 11 18, 13 21 Z" fill="#84cc16" stroke="#3f6212" strokeWidth="0.7" />
        {/* Main 5-petal golden hoa mai blossom */}
        <g transform="translate(17 17)">
          <circle cx="0" cy="-4.4" r="3" fill="#fde047" stroke="#ca8a04" strokeWidth="0.6" />
          <circle cx="4.2" cy="-1.4" r="3" fill="#facc15" stroke="#ca8a04" strokeWidth="0.6" />
          <circle cx="2.6" cy="3.6" r="3" fill="#fde047" stroke="#ca8a04" strokeWidth="0.6" />
          <circle cx="-2.6" cy="3.6" r="3" fill="#facc15" stroke="#ca8a04" strokeWidth="0.6" />
          <circle cx="-4.2" cy="-1.4" r="3" fill="#fde047" stroke="#ca8a04" strokeWidth="0.6" />
          <circle cx="0" cy="0" r="1.9" fill="#d97706" />
          <circle cx="0" cy="0" r="0.8" fill="#fef9c3" />
        </g>
        {/* Tiny secondary blossom bud */}
        <g transform="translate(27 9)">
          <circle cx="0" cy="-2.4" r="1.7" fill="#fef08a" />
          <circle cx="2.2" cy="-0.6" r="1.7" fill="#facc15" />
          <circle cx="1.4" cy="2" r="1.7" fill="#fde047" />
          <circle cx="-1.4" cy="2" r="1.7" fill="#facc15" />
          <circle cx="-2.2" cy="-0.6" r="1.7" fill="#fef08a" />
          <circle cx="0" cy="0" r="1" fill="#b45309" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Festive Tết mini icons for the 3 bottom feature cards:
 * - Red/Gold Gift Box + mini Lì Xì accent (Realtime Monitoring)
 * - Golden-Red Bell + gleaming Golden Shield accent (Protected Audit trail)
 * - Radiant Golden Starburst + 5-Point Gold Star accent (Integrated Data studio)
 */
export function TetLoginStatIcon({ kind }: { kind: "monitoring" | "audit" | "data" }) {
  if (kind === "monitoring") {
    return (
      <div className="tet-login-stat-festive-row" aria-hidden="true">
        <span className="tet-login-stat-festive-icon">
          <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5">
            <defs>
              <linearGradient id="tl-gift-box" x1="4" y1="9" x2="24" y2="25" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#f87171" />
                <stop offset="100%" stopColor="#b91c1c" />
              </linearGradient>
            </defs>
            <rect x="4.5" y="11.5" width="19" height="12.5" rx="2.5" fill="url(#tl-gift-box)" />
            <rect x="3.5" y="8.5" width="21" height="4.2" rx="1.4" fill="#ef4444" />
            <rect x="12.2" y="8.5" width="3.6" height="15.5" fill="#fde047" />
            <path d="M14 8.8 C11 4.2, 6.5 4.8, 8.2 7.8 C9.2 9.4, 12.2 9.2, 14 8.8 Z" fill="#fbbf24" />
            <path d="M14 8.8 C17 4.2, 21.5 4.8, 19.8 7.8 C18.8 9.4, 15.8 9.2, 14 8.8 Z" fill="#fde047" />
          </svg>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/charm-lixi.webp"
          alt=""
          draggable={false}
          className="tet-login-stat-accent is-lixi"
        />
      </div>
    );
  }
  if (kind === "audit") {
    return (
      <div className="tet-login-stat-festive-row" aria-hidden="true">
        <span className="tet-login-stat-festive-icon">
          <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5">
            <defs>
              <linearGradient id="tl-bell-grad" x1="6" y1="4" x2="22" y2="23" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="48%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#dc2626" />
              </linearGradient>
            </defs>
            <path
              d="M14 4.5 C9.8 4.5, 7 7.8, 7 12.2 V16.4 L4.8 19.5 C4.4 20.1, 4.8 21, 5.6 21 H22.4 C23.2 21, 23.6 20.1, 23.2 19.5 L21 16.4 V12.2 C21 7.8, 18.2 4.5, 14 4.5 Z"
              fill="url(#tl-bell-grad)"
              stroke="#fef08a"
              strokeWidth="0.9"
            />
            <circle cx="14" cy="22.8" r="2.2" fill="#fde047" />
          </svg>
        </span>
        <span className="tet-login-stat-accent is-shield">
          <svg viewBox="0 0 24 26" fill="none" className="h-5 w-5">
            <defs>
              <linearGradient id="tl-shield-g" x1="4" y1="2" x2="20" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="50%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <path
              d="M12 2.2 L20.5 5.6 V12.2 C20.5 17.6, 16.9 21.8, 12 23.8 C7.1 21.8, 3.5 17.6, 3.5 12.2 V5.6 L12 2.2 Z"
              fill="url(#tl-shield-g)"
              stroke="#fef3c7"
              strokeWidth="1"
            />
            <path
              d="M12 5.4 L17.6 7.7 V12.1 C17.6 15.8, 15.2 18.8, 12 20.3 C8.8 18.8, 6.4 15.8, 6.4 12.1 V7.7 L12 5.4 Z"
              fill="rgba(180, 83, 9, 0.25)"
            />
          </svg>
        </span>
      </div>
    );
  }
  return (
    <div className="tet-login-stat-festive-row" aria-hidden="true">
      <span className="tet-login-stat-festive-icon">
        <svg viewBox="0 0 28 28" fill="none" className="h-5 w-5">
          <defs>
            <linearGradient id="tl-burst-g" x1="4" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="50%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <path
            d="M14 2.5 L16 10.6 L24 9 L17.8 14 L24 19 L16 17.4 L14 25.5 L12 17.4 L4 19 L10.2 14 L4 9 L12 10.6 Z"
            fill="url(#tl-burst-g)"
          />
          <circle cx="14" cy="14" r="2.6" fill="#fffbeb" />
        </svg>
      </span>
      <span className="tet-login-stat-accent is-star">
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <defs>
            <linearGradient id="tl-star-g" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.6 L14.8 8.4 L21.2 9.2 L16.5 13.7 L17.7 20 L12 16.9 L6.3 20 L7.5 13.7 L2.8 9.2 L9.2 8.4 Z"
            fill="url(#tl-star-g)"
            stroke="#fef08a"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </div>
  );
}

function MiniMaiBlossom() {
  return (
    <svg viewBox="0 0 18 18" fill="none" className="tet-login-greeting-flower" aria-hidden="true">
      <circle cx="9" cy="4.2" r="2.6" fill="#fde047" />
      <circle cx="13.5" cy="7.5" r="2.6" fill="#facc15" />
      <circle cx="11.8" cy="12.8" r="2.6" fill="#fde047" />
      <circle cx="6.2" cy="12.8" r="2.6" fill="#facc15" />
      <circle cx="4.5" cy="7.5" r="2.6" fill="#fde047" />
      <circle cx="9" cy="9" r="1.9" fill="#d97706" />
      <circle cx="9" cy="9" r="0.8" fill="#fef9c3" />
    </svg>
  );
}

/**
 * Festive Lunar New Year footer greeting flanked by blooming golden hoa mai icons.
 */
export function TetLoginGreeting() {
  return (
    <p className="tet-login-greeting" aria-hidden="true">
      <MiniMaiBlossom />
      <span>CHÚC MỪNG NĂM MỚI • AN KHANG THỊNH VƯỢNG</span>
      <MiniMaiBlossom />
    </p>
  );
}

/**
 * Spinning golden 5-petal hoa mai emblem for the synchronized Tết LoadingScreen.
 */
export function TetLoadingSpinner() {
  return (
    <span className="tet-loading-spinner" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9">
        <defs>
          <radialGradient id="tet-spin-center" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="60%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </radialGradient>
        </defs>
        <circle cx="20" cy="9.2" r="5.8" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
        <circle cx="30.3" cy="16.7" r="5.8" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
        <circle cx="26.4" cy="28.8" r="5.8" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
        <circle cx="13.6" cy="28.8" r="5.8" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
        <circle cx="9.7" cy="16.7" r="5.8" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
        <circle cx="20" cy="20" r="4.5" fill="url(#tet-spin-center)" />
      </svg>
    </span>
  );
}
