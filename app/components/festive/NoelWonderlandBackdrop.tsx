"use client";

import { NoelAuroraBorealis } from "./NoelAuroraBorealis";

export function NoelRibbonBanner({ className = "" }: { className?: string }) {
  return (
    <div className={`noel-ribbon-banner ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 460 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="noel-ribbon-svg"
      >
        <defs>
          <linearGradient id="noel-rib-red" x1="66" y1="14" x2="394" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#991b1b" />
            <stop offset="0.18" stopColor="#dc2626" />
            <stop offset="0.5" stopColor="#ef4444" />
            <stop offset="0.82" stopColor="#dc2626" />
            <stop offset="1" stopColor="#991b1b" />
          </linearGradient>
          <linearGradient id="noel-rib-tail" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#991b1b" />
            <stop offset="1" stopColor="#6b0f1a" />
          </linearGradient>
          <linearGradient id="noel-rib-gold" x1="64" y1="12" x2="396" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fef08a" />
            <stop offset="0.5" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#fde68a" />
          </linearGradient>
          <radialGradient id="noel-rib-glow" cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="#fbbf24" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Pine sprigs, holly & warm lights tucked behind ribbon ends */}
        <g>
          <path d="M72 30 C44 12, 22 10, 8 22 C26 26, 46 32, 72 34 Z" fill="#14532d" />
          <path d="M84 22 C66 6, 46 4, 34 14 C52 20, 66 24, 84 26 Z" fill="#166534" />
          <path d="M68 42 C46 54, 28 58, 16 50 C34 46, 52 42, 68 42 Z" fill="#15803d" />
          <circle cx="52" cy="24" r="3.4" fill="#ef4444" />
          <circle cx="45" cy="20" r="2.6" fill="#dc2626" />
          <circle cx="34" cy="16" r="7" fill="url(#noel-rib-glow)" />
          <circle cx="34" cy="16" r="2" fill="#fffbeb" />

          <path d="M388 30 C416 12, 438 10, 452 22 C434 26, 414 32, 388 34 Z" fill="#14532d" />
          <path d="M376 22 C394 6, 414 4, 426 14 C408 20, 394 24, 376 26 Z" fill="#166534" />
          <path d="M392 42 C414 54, 432 58, 444 50 C426 46, 408 42, 392 42 Z" fill="#15803d" />
          <circle cx="408" cy="24" r="3.4" fill="#ef4444" />
          <circle cx="415" cy="20" r="2.6" fill="#dc2626" />
          <circle cx="426" cy="16" r="7" fill="url(#noel-rib-glow)" />
          <circle cx="426" cy="16" r="2" fill="#fffbeb" />
        </g>

        <path d="M74 30 L28 32 L42 46 L26 60 L82 56 Z" fill="url(#noel-rib-tail)" stroke="url(#noel-rib-gold)" strokeWidth="1.6" />
        <path d="M386 30 L432 32 L418 46 L434 60 L378 56 Z" fill="url(#noel-rib-tail)" stroke="url(#noel-rib-gold)" strokeWidth="1.6" />
        <path
          d="M68 23 Q230 6 392 23 L386 56 Q230 41 74 56 Z"
          fill="url(#noel-rib-red)"
          stroke="url(#noel-rib-gold)"
          strokeWidth="2.2"
        />
        <path
          d="M78 27 Q230 12 382 27 M80 51 Q230 37 380 51"
          stroke="#fef08a"
          strokeOpacity="0.48"
          strokeWidth="1.1"
          fill="none"
        />
        <path d="M92 34 L94 38 L98 40 L94 42 L92 46 L90 42 L86 40 L90 38 Z" fill="#fef08a" />
        <path d="M368 34 L370 38 L374 40 L370 42 L368 46 L366 42 L362 40 L366 38 Z" fill="#fef08a" />
      </svg>
      <span className="noel-ribbon-text">Giáng Sinh Vui Vẻ • Merry Christmas!</span>
    </div>
  );
}

function NoelRiggedCornerGarland({ side }: { side: "left" | "right" }) {
  const phase = side === "right" ? " is-phase-b" : "";
  return (
    <div className={`noel-viewport-garland is-${side}`}>
      <div className="noel-corner-sway-wrap">
        {/* Layer 1: Hanging Golden Bell (independent pendulum swing) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/share-corner-charm-bell.webp"
          alt=""
          draggable={false}
          className={`noel-corner-layer is-charm-bell${phase}`}
        />
        {/* Layer 2: Hanging Red Bauble (independent pendulum swing) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/share-corner-charm-bauble-red.webp"
          alt=""
          draggable={false}
          className={`noel-corner-layer is-charm-bauble-red${phase}`}
        />
        {/* Layer 3: Hanging Green Bauble (independent pendulum swing) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/share-corner-charm-bauble-green.webp"
          alt=""
          draggable={false}
          className={`noel-corner-layer is-charm-bauble-green${phase}`}
        />
        {/* Layer 4: Main Lush Pine Corner Branch (overlays hanging cord roots cleanly) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/noel/share-corner-garland.webp"
          alt=""
          draggable={false}
          className="noel-corner-layer is-branch"
        />
        {/* Warm twinkling fairy-light glints nestled along the pine needles */}
        <span className={`noel-garland-glint is-s1${phase}`} />
        <span className={`noel-garland-glint is-s2${phase}`} />
        <span className={`noel-garland-glint is-s3${phase}`} />
        <span className={`noel-garland-glint is-s4${phase}`} />
      </div>
    </div>
  );
}

export function NoelWonderlandBackdrop({ variant }: { variant: "share" | "vault" }) {
  return (
    <div className={`noel-wonderland is-${variant}`} aria-hidden="true">
      {/* Full-bleed hand-painted storybook winter wonderland backdrop (Dark & Light variants via CSS) */}
      <div className="noel-wonderland-painting" />

      {/* Undulating Northern Lights / Aurora Borealis curtains across the upper sky */}
      <NoelAuroraBorealis variant={variant} />

      {/* Top viewport rigged animated pine garlands for /share */}
      {variant === "share" && (
        <>
          <NoelRiggedCornerGarland side="left" />
          <NoelRiggedCornerGarland side="right" />
          <span className="noel-viewport-top-bridge is-left" />
          <span className="noel-viewport-top-bridge is-right" />
        </>
      )}

      {/* Left Foreground Animated Scene: 4-Frame Twinkling Christmas Tree + Live2D-Rigged Reindeer */}
      <div className="noel-wonderland-left">
        <span className="noel-ground-shadow" />

        {/* 4-Frame Hand-Painted Twinkling Christmas Tree with Presents */}
        <div className="noel-anim-tree">
          <span className="noel-tree-star-aura" />
          <div className="noel-sprite-viewport">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/noel/tree-twinkle-strip.webp"
              alt=""
              draggable={false}
              className="noel-sprite-strip is-tree"
            />
          </div>
        </div>

        {/* Live2D-Rigged Reindeer: breathing, wagging tail, prancing hoof, fluttering scarf, nodding & blinking head */}
        <div className="noel-anim-reindeer">
          <div className="noel-reindeer-body-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/reindeer-tail.webp" alt="" draggable={false} className="noel-rig-part is-deer-tail" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/reindeer-front-leg.webp" alt="" draggable={false} className="noel-rig-part is-deer-leg" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/reindeer-body.webp" alt="" draggable={false} className="noel-rig-part is-deer-body" />
            <div className="noel-rig-part is-deer-head-group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/noel/reindeer-head.webp" alt="" draggable={false} className="noel-rig-part" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/noel/reindeer-head-blink.webp" alt="" draggable={false} className="noel-rig-part is-deer-blink" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/reindeer-scarf-tails.webp" alt="" draggable={false} className="noel-rig-part is-deer-scarf" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/reindeer-collar.webp" alt="" draggable={false} className="noel-rig-part is-deer-collar" />
          </div>
        </div>
      </div>

      {/* Right Foreground Animated Scene: Live2D-Rigged Waving Snowman + 4-Frame Twinkling Gifts & Mini Tree */}
      <div className="noel-wonderland-right">
        <span className="noel-ground-shadow" />

        {/* Live2D-Rigged Waving Snowman: dancing bounce, waving mittens, fluttering scarf, tilting & blinking head, bobbing hat */}
        <div className="noel-anim-snowman">
          <div className="noel-snowman-body-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/snowman-arm-left.webp" alt="" draggable={false} className="noel-rig-part is-snow-arm-l" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/snowman-arm-right.webp" alt="" draggable={false} className="noel-rig-part is-snow-arm-r" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/snowman-body.webp" alt="" draggable={false} className="noel-rig-part is-snow-body" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/snowman-scarf-tails.webp" alt="" draggable={false} className="noel-rig-part is-snow-scarf" />
            <div className="noel-rig-part is-snow-head-group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/noel/snowman-head.webp" alt="" draggable={false} className="noel-rig-part" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/noel/snowman-head-blink.webp" alt="" draggable={false} className="noel-rig-part is-snow-blink" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/festive/noel/snowman-hat.webp" alt="" draggable={false} className="noel-rig-part is-snow-hat" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/festive/noel/snowman-collar.webp" alt="" draggable={false} className="noel-rig-part is-snow-collar" />
          </div>
        </div>

        {/* 4-Frame Twinkling Gifts & Mini Decorated Pine Tree */}
        <div className="noel-anim-gifts-tree">
          <div className="noel-sprite-viewport">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/noel/gifts-minitree-strip.webp"
              alt=""
              draggable={false}
              className="noel-sprite-strip is-gifts"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Hand-painted storybook red bow + pine + fairy lights & twin golden bells inside /share dropzone */
export function NoelShareDropDecor() {
  return (
    <div className="noel-share-drop-decor" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/drop-corner-left.webp"
        alt=""
        draggable={false}
        className="noel-drop-corner is-tl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/drop-corner-right.webp"
        alt=""
        draggable={false}
        className="noel-drop-corner is-tr"
      />
    </div>
  );
}

/** Hand-painted storybook ornaments, candy cane, gingerbread men & mini tree inside /share empty box */
export function NoelShareEmptyDecor() {
  return (
    <div className="noel-share-empty-decor" aria-hidden="true">
      {/* Top-left delicate golden thread + painted glossy emerald & crimson baubles */}
      <div className="noel-empty-cluster is-tl">
        <svg viewBox="0 0 130 48" fill="none" className="noel-empty-wire">
          <path d="M0 4 Q62 24 128 6" stroke="#fbbf24" strokeWidth="1.2" opacity="0.82" />
          <line x1="22" y1="10" x2="22" y2="38" stroke="#fde68a" strokeWidth="1.1" />
          <line x1="58" y1="15" x2="58" y2="28" stroke="#fde68a" strokeWidth="1.1" />
          <circle cx="94" cy="14" r="2.6" fill="#fde047" />
          <circle cx="116" cy="9" r="2.2" fill="#fb7185" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-bauble-green.webp" alt="" draggable={false} className="noel-empty-bauble is-b1" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-bauble-red.webp" alt="" draggable={false} className="noel-empty-bauble is-b2" />
      </div>

      {/* Top-right delicate golden thread + painted golden bell & striped candy cane */}
      <div className="noel-empty-cluster is-tr">
        <svg viewBox="0 0 130 48" fill="none" className="noel-empty-wire">
          <path d="M130 4 Q68 24 2 6" stroke="#fbbf24" strokeWidth="1.2" opacity="0.82" />
          <line x1="74" y1="15" x2="74" y2="28" stroke="#fde68a" strokeWidth="1.1" />
          <circle cx="38" cy="14" r="2.6" fill="#fde047" />
          <circle cx="16" cy="9" r="2.2" fill="#38bdf8" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-bell.webp" alt="" draggable={false} className="noel-empty-bell" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-candy-cane.webp" alt="" draggable={false} className="noel-empty-cane" />
      </div>

      {/* Bottom-left painted gingerbread man & candy cane */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/charm-ginger-left.webp"
        alt=""
        draggable={false}
        className="noel-empty-painted is-bl"
      />

      {/* Bottom-right painted mini decorated pine tree & waving gingerbread man */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/charm-tree-ginger.webp"
        alt=""
        draggable={false}
        className="noel-empty-painted is-br"
      />
    </div>
  );
}

/** Lush hand-painted inverted-U pine garland arch + painted storybook charms framing /vault-share 2FA card */
export function NoelVaultCardFrame() {
  return (
    <div className="noel-vault-frame" aria-hidden="true">
      {/* Lush inverted-U pine garland wrapping top & upper left/right edges (matching share 2fa.png) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/noel/vault-card-garland.webp"
        alt=""
        draggable={false}
        className="noel-vault-garland-crown"
      />

      {/* Left border multicolor fairy-light wire + painted crimson bauble + gingerbread man */}
      <div className="noel-vault-rail is-left">
        <svg viewBox="0 0 40 310" fill="none" className="noel-vault-rail-wire">
          <defs>
            <radialGradient id="nvr-y" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#fffbeb" />
              <stop offset="0.4" stopColor="#fde047" stopOpacity="0.88" />
              <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nvr-r" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#fff1f2" />
              <stop offset="0.4" stopColor="#fb7185" stopOpacity="0.88" />
              <stop offset="1" stopColor="#e11d48" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nvr-g" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#ecfdf5" />
              <stop offset="0.4" stopColor="#34d399" stopOpacity="0.85" />
              <stop offset="1" stopColor="#059669" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nvr-b" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#f0f9ff" />
              <stop offset="0.4" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="1" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d="M24 0 Q10 105 22 215 Q26 260 18 302" stroke="#fbbf24" strokeWidth="1.45" opacity="0.82" />
          <circle cx="17" cy="48" r="10.5" fill="url(#nvr-y)" />
          <circle cx="17" cy="48" r="2.8" fill="#fef08a" />
          <circle cx="19" cy="126" r="9.5" fill="url(#nvr-b)" />
          <circle cx="19" cy="126" r="2.5" fill="#bae6fd" />
          <circle cx="20" cy="176" r="10.5" fill="url(#nvr-r)" />
          <circle cx="20" cy="176" r="2.8" fill="#fda4af" />
          <circle cx="22" cy="228" r="10" fill="url(#nvr-y)" />
          <circle cx="22" cy="228" r="2.6" fill="#fef08a" />
          <circle cx="20" cy="272" r="9.5" fill="url(#nvr-g)" />
          <circle cx="20" cy="272" r="2.5" fill="#a7f3d0" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-bauble-red.webp" alt="" draggable={false} className="noel-vault-charm is-left-bauble" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-ginger-single.webp" alt="" draggable={false} className="noel-vault-charm is-left-ginger" />
      </div>

      {/* Right border multicolor fairy-light wire + painted candy cane + golden bell */}
      <div className="noel-vault-rail is-right">
        <svg viewBox="0 0 40 310" fill="none" className="noel-vault-rail-wire">
          <path d="M16 0 Q30 105 18 215 Q14 260 22 302" stroke="#fbbf24" strokeWidth="1.45" opacity="0.82" />
          <circle cx="23" cy="126" r="10.5" fill="url(#nvr-y)" />
          <circle cx="23" cy="126" r="2.8" fill="#fef08a" />
          <circle cx="20" cy="212" r="9.5" fill="url(#nvr-g)" />
          <circle cx="20" cy="212" r="2.5" fill="#a7f3d0" />
          <circle cx="18" cy="252" r="10.5" fill="url(#nvr-r)" />
          <circle cx="18" cy="252" r="2.8" fill="#fda4af" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-candy-cane.webp" alt="" draggable={false} className="noel-vault-charm is-right-cane" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/festive/noel/charm-bell.webp" alt="" draggable={false} className="noel-vault-charm is-right-bell" />
      </div>

      {/* Bottom-left & bottom-right holly berry sprigs hugging the lower card corners */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/festive/noel/vault-corner-holly-left.webp" alt="" draggable={false} className="noel-vault-corner-holly is-bl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/festive/noel/vault-corner-holly-right.webp" alt="" draggable={false} className="noel-vault-corner-holly is-br" />

      {/* Bottom multicolor fairy-light curve & hanging painted baubles beneath the 2FA card */}
      <div className="noel-vault-bottom-row">
        <svg viewBox="0 0 420 28" fill="none" className="noel-vault-bottom-wire">
          <path d="M12 2 Q210 24 408 2" stroke="#fbbf24" strokeWidth="1.4" opacity="0.84" />
          <circle cx="96" cy="9" r="8" fill="url(#nvr-r)" />
          <circle cx="96" cy="9" r="2.5" fill="#fda4af" />
          <circle cx="152" cy="13" r="8" fill="url(#nvr-y)" />
          <circle cx="152" cy="13" r="2.5" fill="#fef08a" />
          <circle cx="210" cy="14" r="8.5" fill="url(#nvr-g)" />
          <circle cx="210" cy="14" r="2.6" fill="#a7f3d0" />
          <circle cx="268" cy="13" r="8" fill="url(#nvr-r)" />
          <circle cx="268" cy="13" r="2.5" fill="#fda4af" />
          <circle cx="324" cy="9" r="8" fill="url(#nvr-y)" />
          <circle cx="324" cy="9" r="2.5" fill="#fef08a" />
        </svg>
        <span className="noel-vault-hang is-g">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/festive/noel/charm-bauble-green.webp" alt="" draggable={false} />
        </span>
        <span className="noel-vault-hang is-r">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/festive/noel/charm-bauble-red.webp" alt="" draggable={false} />
        </span>
      </div>
    </div>
  );
}
