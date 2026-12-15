"use client";

/**
 * Multi-layer Live2D-rigged Flying Chú Lân on Golden Auspicious Cloud Chariot.
 * Combines the 5-part hand-painted Chú Lân rig (bouncy body, wagging tail, waving paw,
 * nodding/blinking head) with a golden-crimson cloud sleigh, treasure pile of gold ingots
 * & lì xì envelopes, and a swinging glowing red silk lantern on the golden prow hook.
 */
export function AnimatedTetLionFlyer({ className = "" }: { className?: string }) {
  return (
    <div className={`tet-lion-flyer-root ${className}`} aria-hidden="true">
      {/* Warm trailing golden aura beneath the cloud chariot */}
      <span className="tet-flyer-cloud-glow" />

      {/* Layer 1 (Back): Swirling Golden-Crimson Auspicious Cloud Back Crest & Prow Hook */}
      <svg
        viewBox="0 0 280 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="tet-flyer-cloud-back"
      >
        <defs>
          <linearGradient id="tet-chariot-cloud-bg" x1="20" y1="82" x2="246" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.96" />
            <stop offset="45%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="tet-chariot-lacquer" x1="50" y1="90" x2="218" y2="122" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
          <linearGradient id="tet-chariot-gold" x1="184" y1="42" x2="256" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="48%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Ornate golden prow lantern hook rising from front-right */}
        <path
          d="M204 102 C228 96, 244 74, 248 54 C250 44, 240 40, 234 48 C230 53, 236 59, 241 56"
          stroke="url(#tet-chariot-gold)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M206 100 C227 94, 241 74, 246 54"
          stroke="#fffbeb"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.72"
        />

        {/* Crimson lacquer sleigh deck nestled inside the clouds */}
        <path
          d="M52 104 Q134 94 216 102 L206 122 Q134 128 62 120 Z"
          fill="url(#tet-chariot-lacquer)"
          stroke="#fde68a"
          strokeWidth="2"
        />

        {/* Back golden cloud curl tail */}
        <path
          d="M12 108 C22 92, 44 88, 60 96 C70 84, 92 84, 106 94 L98 118 C66 126, 26 124, 12 108 Z"
          fill="url(#tet-chariot-cloud-bg)"
          stroke="#fffbeb"
          strokeWidth="1.5"
        />
      </svg>

      {/* Layer 2 (Cargo): Rear Treasure Pile of Lì Xì Envelopes & Gleaming Gold Ingots */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/charm-lixi.webp"
        alt=""
        draggable={false}
        className="tet-flyer-cargo-lixi is-back"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/charm-lixi.webp"
        alt=""
        draggable={false}
        className="tet-flyer-cargo-lixi is-front"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/festive/tet/charm-gold-ingots.webp"
        alt=""
        draggable={false}
        className="tet-flyer-cargo-ingots"
      />

      {/* Layer 3 (Hero): Full 5-Part Live2D-Rigged Dancing Chú Lân */}
      <div className="tet-flyer-lion-rig">
        <div className="tet-lion-body-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/lion-tail.webp"
            alt=""
            draggable={false}
            className="tet-rig-part is-lion-tail"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/lion-paw.webp"
            alt=""
            draggable={false}
            className="tet-rig-part is-lion-paw"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/tet/lion-body.webp"
            alt=""
            draggable={false}
            className="tet-rig-part is-lion-body"
          />
          <div className="tet-rig-part is-lion-head-group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/lion-head.webp"
              alt=""
              draggable={false}
              className="tet-rig-part"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/lion-head-blink.webp"
              alt=""
              draggable={false}
              className="tet-rig-part is-lion-blink"
            />
          </div>
        </div>
      </div>

      {/* Layer 4 (Foreground): Lush Swirling Golden Cloud Front Crest overlapping paws */}
      <svg
        viewBox="0 0 280 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="tet-flyer-cloud-front"
      >
        <defs>
          <linearGradient id="tet-chariot-cloud-fg" x1="26" y1="104" x2="236" y2="140" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.98" />
            <stop offset="48%" stopColor="#fde68a" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.94" />
          </linearGradient>
        </defs>
        <path
          d="M24 118 C40 104, 62 104, 78 112 C94 98, 126 98, 144 110 C162 100, 190 100, 206 112 C220 106, 236 112, 238 122 C230 134, 200 138, 166 135 C132 140, 84 140, 50 134 C32 132, 20 126, 24 118 Z"
          fill="url(#tet-chariot-cloud-fg)"
          stroke="#fffbeb"
          strokeWidth="1.8"
        />
        <path
          d="M48 122 C66 114, 86 115, 102 122 M126 122 C146 114, 170 114, 190 122 M200 120 C212 117, 222 119, 228 123"
          stroke="#b45309"
          strokeOpacity="0.42"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Layer 5 (Prow): Swinging Glowing Red Silk Lantern + Flickering Warm Glow */}
      <div className="tet-flyer-prow-lantern">
        <span className="tet-flyer-lantern-glow" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/charm-lantern.webp"
          alt=""
          draggable={false}
          className="tet-flyer-lantern-img"
        />
      </div>
    </div>
  );
}
