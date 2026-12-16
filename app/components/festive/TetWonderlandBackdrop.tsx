"use client";

import type { CSSProperties } from "react";

interface ShareCloudSpec {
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

interface SkyLanternSpec {
  id: string;
  left: string;
  size: string;
  dur: string;
  delay: string;
  driftX: string;
}

const SHARE_CLOUDS: ShareCloudSpec[] = [
  { id: "sc1", variant: 1, top: "9%", width: "clamp(82px, 8.6vw, 134px)", opacity: 0.72, dur: "52s", delay: "-10s", bobDur: "6.8s" },
  { id: "sc2", variant: 2, top: "16%", width: "clamp(70px, 7.2vw, 112px)", opacity: 0.65, dur: "60s", delay: "-34s", bobDur: "7.6s", reverse: true },
  { id: "sc3", variant: 1, top: "32%", width: "clamp(76px, 7.8vw, 120px)", opacity: 0.56, dur: "66s", delay: "-22s", bobDur: "8.2s" },
  { id: "sc4", variant: 2, top: "46%", width: "clamp(64px, 6.4vw, 98px)", opacity: 0.48, dur: "58s", delay: "-45s", bobDur: "7.0s", reverse: true },
  { id: "sc5", variant: 1, top: "24%", width: "clamp(68px, 6.8vw, 106px)", opacity: 0.52, dur: "72s", delay: "-56s", bobDur: "7.9s" },
];

const RISING_SKY_LANTERNS: SkyLanternSpec[] = [
  { id: "sl1", left: "9%", size: "18px", dur: "19s", delay: "-3s", driftX: "22px" },
  { id: "sl2", left: "18%", size: "14px", dur: "23s", delay: "-11s", driftX: "-16px" },
  { id: "sl3", left: "26%", size: "12px", dur: "27s", delay: "-18s", driftX: "14px" },
  { id: "sl4", left: "74%", size: "13px", dur: "25s", delay: "-7s", driftX: "-18px" },
  { id: "sl5", left: "83%", size: "16px", dur: "21s", delay: "-15s", driftX: "20px" },
  { id: "sl6", left: "91%", size: "19px", dur: "18s", delay: "-1s", driftX: "-14px" },
];

/**
 * 5-layer rigged overhanging Hoa Mai & Hoa Đào corner garland where the branch sways softly
 * and all 2 red lanterns + 2 crimson lì xì swing independently like pendulums.
 */
function TetRiggedCornerGarland({
  className,
  phaseOffset = false,
}: {
  className: string;
  phaseOffset?: boolean;
}) {
  return (
    <div className={`${className} ${phaseOffset ? "is-phase-b" : ""}`} aria-hidden="true">
      <div className="tet-corner-sway-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/share-corner-branch.webp"
          alt=""
          draggable={false}
          className="tet-corner-layer is-branch"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/share-corner-lantern-1.webp"
          alt=""
          draggable={false}
          className="tet-corner-layer is-lan1"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/share-corner-lixi-1.webp"
          alt=""
          draggable={false}
          className="tet-corner-layer is-lixi1"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/share-corner-lantern-2.webp"
          alt=""
          draggable={false}
          className="tet-corner-layer is-lan2"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/share-corner-lixi-2.webp"
          alt=""
          draggable={false}
          className="tet-corner-layer is-lixi2"
        />
      </div>
    </div>
  );
}

export function TetRibbonBanner({ className = "" }: { className?: string }) {
  return (
    <div className={`tet-ribbon-banner ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 460 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="tet-ribbon-svg"
      >
        <defs>
          <linearGradient id="tet-rib-red" x1="66" y1="14" x2="394" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#881337" />
            <stop offset="0.18" stopColor="#be123c" />
            <stop offset="0.5" stopColor="#dc2626" />
            <stop offset="0.82" stopColor="#be123c" />
            <stop offset="1" stopColor="#881337" />
          </linearGradient>
          <linearGradient id="tet-rib-tail" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#9f1239" />
            <stop offset="1" stopColor="#580a1c" />
          </linearGradient>
          <linearGradient id="tet-rib-gold" x1="64" y1="12" x2="396" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fef08a" />
            <stop offset="0.5" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#fde68a" />
          </linearGradient>
          <radialGradient id="tet-rib-glow" cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="#fbbf24" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Blooming hoa mai (left) & hoa đào (right) sprigs tucked behind silk ribbon ends */}
        <g>
          {/* Left golden hoa mai branch & blossom */}
          <path d="M74 30 C46 14, 24 12, 10 22" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M68 42 C46 52, 28 56, 16 48" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          <circle cx="46" cy="20" r="4.2" fill="#facc15" />
          <circle cx="52" cy="24" r="4.2" fill="#fde047" />
          <circle cx="48" cy="29" r="4.2" fill="#facc15" />
          <circle cx="42" cy="26" r="4.2" fill="#fde047" />
          <circle cx="47" cy="25" r="2.2" fill="#d97706" />
          <circle cx="24" cy="18" r="7" fill="url(#tet-rib-glow)" />
          <circle cx="24" cy="18" r="2.2" fill="#fffbeb" />

          {/* Right pink hoa đào branch & blossom */}
          <path d="M386 30 C414 14, 436 12, 450 22" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M392 42 C414 52, 432 56, 444 48" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          <circle cx="414" cy="20" r="4.2" fill="#fb7185" />
          <circle cx="408" cy="24" r="4.2" fill="#fda4af" />
          <circle cx="412" cy="29" r="4.2" fill="#fb7185" />
          <circle cx="418" cy="26" r="4.2" fill="#fda4af" />
          <circle cx="413" cy="25" r="2.2" fill="#fef08a" />
          <circle cx="436" cy="18" r="7" fill="url(#tet-rib-glow)" />
          <circle cx="436" cy="18" r="2.2" fill="#fffbeb" />
        </g>

        <path d="M74 30 L28 32 L42 46 L26 60 L82 56 Z" fill="url(#tet-rib-tail)" stroke="url(#tet-rib-gold)" strokeWidth="1.6" />
        <path d="M386 30 L432 32 L418 46 L434 60 L378 56 Z" fill="url(#tet-rib-tail)" stroke="url(#tet-rib-gold)" strokeWidth="1.6" />
        <path
          d="M62 23 Q230 6 398 23 L392 56 Q230 41 68 56 Z"
          fill="url(#tet-rib-red)"
          stroke="url(#tet-rib-gold)"
          strokeWidth="2.2"
        />
        <path
          d="M72 27 Q230 12 388 27 M74 51 Q230 37 386 51"
          stroke="#fef08a"
          strokeOpacity="0.52"
          strokeWidth="1.15"
          fill="none"
        />
        {/* Golden 4-point auspicious stars flanking the Vietnamese greeting */}
        <path d="M84 34 L86 38 L90 40 L86 42 L84 46 L82 42 L78 40 L82 38 Z" fill="#fef08a" />
        <path d="M376 34 L378 38 L382 40 L378 42 L376 46 L374 42 L370 40 L374 38 Z" fill="#fef08a" />
      </svg>
      <span className="tet-ribbon-text">Chúc Mừng Năm Mới • An Khang Thịnh Vượng!</span>
    </div>
  );
}

export function TetWonderlandBackdrop({ variant }: { variant: "share" | "vault" }) {
  return (
    <div className={`tet-wonderland is-${variant}`} aria-hidden="true">
      {/* Full-bleed hand-painted Vietnamese Tết backdrop (Dark fireworks night & Light spring morning via CSS) */}
      <div className="tet-wonderland-painting" />

      {/* Gently Drifting Traditional Vietnamese Clouds (Mây Lành) across the sky */}
      <div className="tet-share-clouds">
        {SHARE_CLOUDS.map((cloud) => (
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

      {/* Rising Glowing Sky Lanterns (Đèn Trời) & Firework Shimmer Glints */}
      <div className="tet-share-sky-lanterns">
        {RISING_SKY_LANTERNS.map((sl) => (
          <span
            key={sl.id}
            className="tet-sky-lantern"
            style={
              {
                left: sl.left,
                "--sl-size": sl.size,
                "--sl-dur": sl.dur,
                "--sl-delay": sl.delay,
                "--sl-drift": sl.driftX,
              } as CSSProperties
            }
          />
        ))}
        <span className="tet-share-fw-glint is-f1" />
        <span className="tet-share-fw-glint is-f2" />
        <span className="tet-share-fw-glint is-f3" />
        <span className="tet-share-fw-glint is-f4" />
      </div>

      {/* Top viewport rigged overhanging hoa mai & hoa đào lantern garlands for /share */}
      {variant === "share" && (
        <>
          <TetRiggedCornerGarland className="tet-viewport-garland is-left" />
          <TetRiggedCornerGarland className="tet-viewport-garland is-right" phaseOffset />
        </>
      )}

      {/* Left Foreground Animated Scene: 4-Frame Twinkling Hoa Đào Bonsai Tree + Live2D-Rigged Chú Lân */}
      <div className="tet-wonderland-left">
        <span className="tet-ground-shadow" />

        {/* 4-Frame Hand-Painted Blooming Hoa Đào Tree with Glowing Red Lanterns & Lì Xì */}
        <div className="tet-anim-dao-tree">
          <span className="tet-blossom-aura is-dao" />
          <div className="tet-sprite-viewport">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/dao-tree-twinkle-strip.webp"
              alt=""
              draggable={false}
              className="tet-sprite-strip is-dao"
            />
          </div>
        </div>

        {/* Live2D-Rigged Chú Lân: bouncy lion dance, wagging fluffy tail, waving paw, tilting & blinking head */}
        <div className="tet-anim-lion">
          <div className="tet-lion-body-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/tet/lion-tail.webp" alt="" draggable={false} className="tet-rig-part is-lion-tail" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/tet/lion-paw.webp" alt="" draggable={false} className="tet-rig-part is-lion-paw" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/tet/lion-body.webp" alt="" draggable={false} className="tet-rig-part is-lion-body" />
            <div className="tet-rig-part is-lion-head-group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/tet/lion-head.webp" alt="" draggable={false} className="tet-rig-part" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/tet/lion-head-blink.webp" alt="" draggable={false} className="tet-rig-part is-lion-blink" />
            </div>
          </div>
        </div>
      </div>

      {/* Right Foreground Animated Scene: 4-Frame Twinkling Hoa Mai Vàng Tree + Sparkling Tết Gifts & Ingots */}
      <div className="tet-wonderland-right">
        <span className="tet-ground-shadow" />

        {/* 4-Frame Hand-Painted Blooming Hoa Mai Vàng Tree with Glowing Red Lanterns */}
        <div className="tet-anim-mai-tree">
          <span className="tet-blossom-aura is-mai" />
          <div className="tet-sprite-viewport">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/mai-tree-twinkle-strip.webp"
              alt=""
              draggable={false}
              className="tet-sprite-strip is-mai"
            />
          </div>
        </div>

        {/* 4-Frame Sparkling Bánh Chưng, Dưa Hấu Đỏ, Lì Xì & Thỏi Vàng Gift Pile */}
        <div className="tet-anim-gifts">
          <div className="tet-sprite-viewport">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/tet-gifts-strip.webp"
              alt=""
              draggable={false}
              className="tet-sprite-strip is-gifts"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Rigged swaying hoa mai & hoa đào lantern corner branches inside /share dropzone */
export function TetShareDropDecor() {
  return (
    <div className="tet-share-drop-decor" aria-hidden="true">
      <TetRiggedCornerGarland className="tet-drop-corner is-tl" />
      <TetRiggedCornerGarland className="tet-drop-corner is-tr" phaseOffset />
    </div>
  );
}

/** Hand-painted swaying red lanterns, lì xì, bánh chưng & golden ingots inside /share empty box */
export function TetShareEmptyDecor() {
  return (
    <div className="tet-share-empty-decor" aria-hidden="true">
      {/* Top-left delicate golden cord + swaying red silk lantern & lucky lì xì */}
      <div className="tet-empty-cluster is-tl">
        <svg viewBox="0 0 130 48" fill="none" className="tet-empty-wire">
          <path d="M0 4 Q62 24 128 6" stroke="#fbbf24" strokeWidth="1.2" opacity="0.86" />
          <line x1="24" y1="10" x2="24" y2="30" stroke="#fde68a" strokeWidth="1.15" />
          <line x1="66" y1="15" x2="66" y2="26" stroke="#fde68a" strokeWidth="1.15" />
          <circle cx="96" cy="14" r="2.6" fill="#fde047" className="tet-wire-bulb is-b1" />
          <circle cx="116" cy="9" r="2.2" fill="#fb7185" className="tet-wire-bulb is-b2" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lantern.webp" alt="" draggable={false} className="tet-empty-charm is-lantern" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lixi.webp" alt="" draggable={false} className="tet-empty-charm is-lixi" />
      </div>

      {/* Top-right delicate golden cord + swaying lantern coin pendant & lì xì */}
      <div className="tet-empty-cluster is-tr">
        <svg viewBox="0 0 130 48" fill="none" className="tet-empty-wire">
          <path d="M130 4 Q68 24 2 6" stroke="#fbbf24" strokeWidth="1.2" opacity="0.86" />
          <line x1="66" y1="15" x2="66" y2="26" stroke="#fde68a" strokeWidth="1.15" />
          <line x1="106" y1="10" x2="106" y2="30" stroke="#fde68a" strokeWidth="1.15" />
          <circle cx="36" cy="14" r="2.6" fill="#fde047" className="tet-wire-bulb is-b2" />
          <circle cx="16" cy="9" r="2.2" fill="#fb7185" className="tet-wire-bulb is-b1" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lixi.webp" alt="" draggable={false} className="tet-empty-charm is-lixi-r" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lantern-coin.webp" alt="" draggable={false} className="tet-empty-charm is-lantern-r" />
      </div>

      {/* Bottom-left painted Tết gift box & bánh chưng */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/charm-gift-banhchung.webp"
        alt=""
        draggable={false}
        className="tet-empty-painted is-bl"
      />

      {/* Bottom-right painted ribboned watermelon, bánh chưng & golden ingots */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/charm-watermelon-banhchung.webp"
        alt=""
        draggable={false}
        className="tet-empty-painted is-br"
      />
    </div>
  );
}

/** Lush hand-painted hoa mai & hoa đào blossom arch + swaying charms framing /vault-share 2FA card */
export function TetVaultCardFrame() {
  return (
    <div className="tet-vault-frame" aria-hidden="true">
      {/* Symmetrical hoa mai & hoa đào arch with central crimson lucky knot & twin lanterns */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/share-card-garland.webp"
        alt=""
        draggable={false}
        className="tet-vault-garland-crown"
      />

      {/* Left border golden fairy-light cord + swaying lì xì & golden ingots */}
      <div className="tet-vault-rail is-left">
        <svg viewBox="0 0 40 310" fill="none" className="tet-vault-rail-wire">
          <defs>
            <radialGradient id="tvr-y" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#fffbeb" />
              <stop offset="0.4" stopColor="#fde047" stopOpacity="0.88" />
              <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="tvr-r" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#fff1f2" />
              <stop offset="0.4" stopColor="#fb7185" stopOpacity="0.88" />
              <stop offset="1" stopColor="#e11d48" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d="M24 0 Q10 105 22 215 Q26 260 18 300" stroke="#fbbf24" strokeWidth="1.35" opacity="0.82" />
          <circle cx="17" cy="48" r="10" fill="url(#tvr-y)" className="tet-wire-bulb is-b1" />
          <circle cx="17" cy="48" r="2.6" fill="#fef08a" />
          <circle cx="20" cy="170" r="10" fill="url(#tvr-r)" className="tet-wire-bulb is-b2" />
          <circle cx="20" cy="170" r="2.6" fill="#fda4af" />
          <circle cx="22" cy="222" r="9.5" fill="url(#tvr-y)" className="tet-wire-bulb is-b1" />
          <circle cx="22" cy="222" r="2.4" fill="#fef08a" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lixi.webp" alt="" draggable={false} className="tet-vault-charm is-left-lixi" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-gold-ingots.webp" alt="" draggable={false} className="tet-vault-charm is-left-ingots" />
      </div>

      {/* Right border golden fairy-light cord + swaying red silk lantern & lì xì */}
      <div className="tet-vault-rail is-right">
        <svg viewBox="0 0 40 310" fill="none" className="tet-vault-rail-wire">
          <path d="M16 0 Q30 105 18 215 Q14 260 22 300" stroke="#fbbf24" strokeWidth="1.35" opacity="0.82" />
          <circle cx="23" cy="128" r="10" fill="url(#tvr-y)" className="tet-wire-bulb is-b2" />
          <circle cx="23" cy="128" r="2.6" fill="#fef08a" />
          <circle cx="18" cy="236" r="10" fill="url(#tvr-r)" className="tet-wire-bulb is-b1" />
          <circle cx="18" cy="236" r="2.6" fill="#fda4af" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lantern-coin.webp" alt="" draggable={false} className="tet-vault-charm is-right-lantern" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/tet/charm-lixi.webp" alt="" draggable={false} className="tet-vault-charm is-right-lixi" />
      </div>

      {/* Bottom golden silk cord & twin swaying painted lanterns beneath the 2FA card */}
      <div className="tet-vault-bottom-row">
        <svg viewBox="0 0 420 26" fill="none" className="tet-vault-bottom-wire">
          <path d="M12 2 Q210 22 408 2" stroke="#fbbf24" strokeWidth="1.25" opacity="0.82" />
          <circle cx="136" cy="11" r="7" fill="url(#tvr-y)" className="tet-wire-bulb is-b1" />
          <circle cx="136" cy="11" r="2.2" fill="#fef08a" />
          <circle cx="210" cy="13" r="7" fill="url(#tvr-r)" className="tet-wire-bulb is-b2" />
          <circle cx="210" cy="13" r="2.2" fill="#fda4af" />
          <circle cx="284" cy="11" r="7" fill="url(#tvr-y)" className="tet-wire-bulb is-b1" />
          <circle cx="284" cy="11" r="2.2" fill="#fef08a" />
        </svg>
        <span className="tet-vault-hang is-l">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/festive/tet/charm-lantern.webp" alt="" draggable={false} />
        </span>
        <span className="tet-vault-hang is-r">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/festive/tet/charm-lantern-coin.webp" alt="" draggable={false} />
        </span>
      </div>
    </div>
  );
}
