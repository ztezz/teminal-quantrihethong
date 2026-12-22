"use client";

import { Lock, ShieldCheck } from "lucide-react";
import { AnimatedSantaSleigh } from "./AnimatedSantaSleigh";

/**
 * Full-viewport hand-painted Christmas winter night/morning backdrop for the Login screen.
 * Hidden via CSS unless html[data-festive-theme="christmas"] is active.
 */
export function NoelLoginBackdrop() {
  return (
    <div className="noel-login-backdrop" aria-hidden="true">
      <div className="noel-login-painting" />
      <div className="noel-login-twinkles">
        <span className="noel-login-star is-north" />
        <span className="noel-login-star is-s1" />
        <span className="noel-login-star is-s2" />
        <span className="noel-login-star is-s3" />
        <span className="noel-login-star is-s4" />
        <span className="noel-login-star is-s5" />
        <span className="noel-login-star is-s6" />
      </div>
    </div>
  );
}

/**
 * Outer Christmas frame around the split login card:
 * - Top-left & top-right lush evergreen pine garlands with pinecones, holly berries, snow caps & hanging gold ornaments
 * - Flying Santa Claus sleigh & two leaping reindeer with golden stardust trail, soft cloud & "Ho Ho Ho!" speech bubble
 */
function NoelRiggedLoginGarland({ side }: { side: "left" | "right" }) {
  const phase = side === "right" ? " is-phase-b" : "";
  return (
    <div className={`noel-login-garland is-${side}`}>
      <div className="noel-login-garland-sway">
        {/* Layer 1: Hanging Gold Bauble (independent pendulum swing) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/login-garland-bauble.webp"
          alt=""
          draggable={false}
          className={`noel-login-garland-layer is-bauble${phase}`}
        />
        {/* Layer 2: Hanging Top Gold Star (independent pendulum swing) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/login-garland-star-top.webp"
          alt=""
          draggable={false}
          className={`noel-login-garland-layer is-star-top${phase}`}
        />
        {/* Layer 3: Hanging Bottom Gold Star (left corner only; right corner masks below 54% for Santa sleigh) */}
        {side === "left" && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/festive/noel/login-garland-star-bottom.webp"
            alt=""
            draggable={false}
            className="noel-login-garland-layer is-star-bottom"
          />
        )}
        {/* Layer 4: Pine Garland Branch + Snow Cap (overlays string roots seamlessly) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/login-garland-branch.webp"
          alt=""
          draggable={false}
          className="noel-login-garland-layer is-branch"
        />
        {/* Warm fairy-light twinkle glints nestled in the pine needles */}
        <span className={`noel-garland-glint is-g1${phase}`} />
        <span className={`noel-garland-glint is-g2${phase}`} />
        <span className={`noel-garland-glint is-g3${phase}`} />
        {side === "left" && <span className="noel-garland-glint is-g4" />}
      </div>
    </div>
  );
}

export function NoelLoginCardDecor() {
  return (
    <div className="noel-login-card-decor" aria-hidden="true">
      {/* Top-Left Corner Pine Garland + Snow Cap + Independently Swinging Gold Bauble & Stars */}
      <NoelRiggedLoginGarland side="left" />

      {/* Top-Right Corner Pine Garland + Snow Cap + Independently Swinging Gold Bauble & Star */}
      <NoelRiggedLoginGarland side="right" />

      {/* Flying Santa Sleigh + Two Reindeer + Golden Stardust Trail + "Ho Ho Ho!" Bubble */}
      <div className="noel-login-sleigh-scene">
        <div className="noel-login-sleigh-cloud" />

        {/* Shimmering Golden Stardust Arc */}
        <svg
          viewBox="0 0 420 140"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="noel-login-stardust-svg"
        >
          <defs>
            <linearGradient id="noel-stardust-grad" x1="16" y1="30" x2="390" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0" />
              <stop offset="22%" stopColor="#fcd34d" stopOpacity="0.62" />
              <stop offset="56%" stopColor="#fef08a" stopOpacity="0.88" />
              <stop offset="86%" stopColor="#f59e0b" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </linearGradient>
            <filter id="noel-stardust-blur" x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>
          <path
            d="M20 26 C88 78, 178 106, 258 98 C316 92, 362 96, 404 72"
            stroke="url(#noel-stardust-grad)"
            strokeWidth="12"
            strokeLinecap="round"
            filter="url(#noel-stardust-blur)"
            opacity="0.7"
          />
          <path
            d="M28 32 C94 82, 182 104, 260 96 C318 90, 364 92, 400 70"
            stroke="url(#noel-stardust-grad)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="6 9"
            className="noel-login-stardust-flow"
          />
          {/* Twinkling stardust motes */}
          <circle cx="58" cy="50" r="2.2" fill="#fef9c3" className="noel-login-mote is-m1" />
          <circle cx="94" cy="70" r="1.7" fill="#fde047" className="noel-login-mote is-m2" />
          <circle cx="136" cy="88" r="2.4" fill="#fffbeb" className="noel-login-mote is-m3" />
          <circle cx="192" cy="96" r="1.8" fill="#fcd34d" className="noel-login-mote is-m4" />
          <circle cx="264" cy="98" r="2.3" fill="#fef08a" className="noel-login-mote is-m2" />
          <circle cx="318" cy="95" r="1.9" fill="#fffbeb" className="noel-login-mote is-m1" />
          <circle cx="358" cy="84" r="2.1" fill="#fde047" className="noel-login-mote is-m3" />
          <circle cx="386" cy="74" r="1.6" fill="#fef9c3" className="noel-login-mote is-m4" />
        </svg>

        {/* Animated Sleigh & Reindeer Convoy */}
        <div className="noel-login-sleigh-convoy">
          {/* Speech Bubble "Ho Ho Ho!" */}
          <span className="noel-login-hohoho">Ho Ho Ho!</span>

          {/* Golden Reins connecting Sleigh to Reindeer */}
          <svg
            viewBox="0 0 360 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="noel-login-reins-svg"
          >
            <path
              d="M126 62 Q178 78 228 60"
              stroke="#fcd34d"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M128 68 Q206 86 296 58"
              stroke="#fde68a"
              strokeWidth="1.35"
              strokeLinecap="round"
              opacity="0.8"
            />
          </svg>

          {/* Animated Multi-Frame Live2D Santa in Ornate Sleigh */}
          <AnimatedSantaSleigh className="noel-login-santa-img" />

          {/* Companion Reindeer (rear) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/noel/reindeer-companion.webp"
            alt=""
            draggable={false}
            className="noel-login-deer is-rear"
          />

          {/* Lead Rudolph Reindeer (front) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/noel/reindeer-rudolph.webp"
            alt=""
            draggable={false}
            className="noel-login-deer is-lead"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Geometric cyan NodeShell knot logo wearing a cute mini Santa hat (for Noel mode).
 */
export function NoelLoginBrandLogo() {
  return (
    <span className="noel-login-brand-emblem" aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7">
        <defs>
          <linearGradient id="ns-knot-a" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        <path
          d="M18 4.5 L29.5 11.2 V24.8 L18 31.5 L6.5 24.8 V11.2 Z"
          stroke="url(#ns-knot-a)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="rgba(56, 189, 248, 0.1)"
        />
        <path
          d="M18 9.2 L25.2 13.4 V22.6 L18 26.8 L10.8 22.6 V13.4 Z"
          stroke="#bae6fd"
          strokeWidth="1.5"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <path
          d="M18 4.5 V18 M29.5 11.2 L18 18 M6.5 11.2 L18 18 M18 18 V31.5"
          stroke="#7dd3fc"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.72"
        />
        <circle cx="18" cy="18" r="2.6" fill="#e0f2fe" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/santa-hat.webp"
        alt=""
        draggable={false}
        className="noel-login-brand-hat"
      />
    </span>
  );
}

/**
 * Golden laurel/pine wreath framing the "SYSTEM ONLINE" pill badge in Noel mode.
 */
export function NoelLoginOnlineWreath() {
  return (
    <svg
      viewBox="0 0 184 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="noel-login-online-wreath"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="noel-wreath-gold" x1="0" y1="0" x2="184" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      {/* Left curved golden laurel arc */}
      <g stroke="url(#noel-wreath-gold)" strokeWidth="1.35" strokeLinecap="round">
        <path d="M26 36 C11 31, 6 19, 13 10 C17 6, 22 4, 28 4" />
        <path d="M13 28 L6 25 M10 21 L4 17 M12 14 L7 9 M18 9 L15 3" />
        <path d="M16 32 L21 29 M14 23 L20 22 M16 15 L22 15" opacity="0.8" />
      </g>
      <circle cx="11" cy="24" r="1.6" fill="#fef08a" />
      <circle cx="14" cy="12" r="1.5" fill="#fb7185" />
      {/* Right curved golden laurel arc */}
      <g stroke="url(#noel-wreath-gold)" strokeWidth="1.35" strokeLinecap="round">
        <path d="M158 36 C173 31, 178 19, 171 10 C167 6, 162 4, 156 4" />
        <path d="M171 28 L178 25 M174 21 L180 17 M172 14 L177 9 M166 9 L169 3" />
        <path d="M168 32 L163 29 M170 23 L164 22 M168 15 L162 15" opacity="0.8" />
      </g>
      <circle cx="173" cy="24" r="1.6" fill="#fef08a" />
      <circle cx="170" cy="12" r="1.5" fill="#fb7185" />
    </svg>
  );
}

/**
 * Hand-painted pine & holly corner sprig with dangling gold stars for the terminal status box.
 */
export function NoelLoginTerminalSprig() {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/festive/noel/login-terminal-sprig.webp"
      alt=""
      draggable={false}
      aria-hidden="true"
      className="noel-login-terminal-sprig"
    />
  );
}

/**
 * Festive golden glowing padlock (or 2FA shield) with holly leaves & crimson berries for Noel mode.
 */
export function NoelLoginAuthBadge({ twoFactor }: { twoFactor: boolean }) {
  return (
    <div className="noel-login-auth-emblem" aria-hidden="true">
      <span className="noel-login-auth-halo" />
      <span className="noel-login-auth-icon-core">
        {twoFactor ? (
          <ShieldCheck className="w-7 h-7 text-amber-200 drop-shadow-[0_2px_10px_rgba(251,191,36,0.55)]" strokeWidth={2} />
        ) : (
          <Lock className="w-7 h-7 text-amber-200 drop-shadow-[0_2px_10px_rgba(251,191,36,0.55)]" strokeWidth={2.1} />
        )}
      </span>
      {/* Tiny holly leaves & red berries nestled at bottom-right of the golden lock */}
      <svg viewBox="0 0 28 24" fill="none" className="noel-login-auth-holly">
        <path d="M12 14 C16 6, 23 4, 26 8 C22 11, 22 15, 25 18 C19 19, 14 17, 12 14 Z" fill="#15803d" stroke="#14532d" strokeWidth="0.9" />
        <path d="M11 16 C7 19, 3 19, 2 15 C5 13, 6 10, 5 7 C9 9, 12 12, 11 16 Z" fill="#16a34a" stroke="#14532d" strokeWidth="0.9" />
        <circle cx="11.5" cy="14.5" r="2.7" fill="#ef4444" />
        <circle cx="15" cy="16.2" r="2.3" fill="#dc2626" />
        <circle cx="10.7" cy="13.6" r="0.8" fill="#fecaca" />
      </svg>
    </div>
  );
}

/**
 * Festive mini icons for the 3 bottom feature cards in Noel mode:
 * - Gift Box (Realtime Monitoring)
 * - Christmas Bell (Protected Audit trail)
 * - Golden Star (Integrated Data studio)
 */
export function NoelLoginStatIcon({ kind }: { kind: "monitoring" | "audit" | "data" }) {
  if (kind === "monitoring") {
    return (
      <span className="noel-login-stat-festive-icon" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6">
          <defs>
            <linearGradient id="nl-gift-box" x1="4" y1="9" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
          <rect x="4.5" y="11.5" width="19" height="12.5" rx="2.5" fill="url(#nl-gift-box)" />
          <rect x="3.5" y="8.5" width="21" height="4.2" rx="1.4" fill="#ef4444" />
          <rect x="12.2" y="8.5" width="3.6" height="15.5" fill="#fde047" />
          <path d="M14 8.8 C11 4.2, 6.5 4.8, 8.2 7.8 C9.2 9.4, 12.2 9.2, 14 8.8 Z" fill="#fbbf24" />
          <path d="M14 8.8 C17 4.2, 21.5 4.8, 19.8 7.8 C18.8 9.4, 15.8 9.2, 14 8.8 Z" fill="#fde047" />
        </svg>
      </span>
    );
  }
  if (kind === "audit") {
    return (
      <span className="noel-login-stat-festive-icon" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/charm-bell.webp"
          alt=""
          draggable={false}
          className="h-6 w-6 object-contain drop-shadow-[0_2px_6px_rgba(251,191,36,0.45)]"
        />
      </span>
    );
  }
  return (
    <span className="noel-login-stat-festive-icon" aria-hidden="true">
      <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6">
        <defs>
          <linearGradient id="nl-star-g" x1="5" y1="3" x2="23" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        <path
          d="M14 3.5 L17.1 10.1 L24.3 11 L19 16 L20.4 23.2 L14 19.6 L7.6 23.2 L9 16 L3.7 11 L10.9 10.1 Z"
          fill="url(#nl-star-g)"
          stroke="#fef08a"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
