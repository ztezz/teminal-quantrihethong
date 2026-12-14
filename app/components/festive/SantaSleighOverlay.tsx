"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { playFestiveGiftChime } from "@/lib/client/festive-sfx";

interface SantaSleighOverlayProps {
  enabled: boolean;
  sfxVolume?: number;
}

interface SleighFlight {
  id: number;
  direction: "ltr" | "rtl";
  topPercent: number;
  durationSec: number;
}

interface DroppedGift {
  id: number;
  x: number;
  y: number;
  color: string;
  ribbon: string;
  wish: string;
}

const CHRISTMAS_WISHES = [
  "Giáng Sinh an lành! Chúc server luôn xanh, uptime 99.99%!",
  "Ho Ho Ho! Chúc bạn mùa Noel ấm áp, deploy mượt không một lỗi nhỏ!",
  "Merry Christmas! Chúc năm mới thật nhiều sức khỏe & dự án thành công!",
  "Quà từ ông già Noel: Chúc hệ thống luôn mát mẻ, backup luôn trọn vẹn!",
  "Giáng Sinh vui vẻ! Chúc bạn tràn đầy niềm vui và thật nhiều may mắn!",
  "Ho Ho Ho! Gửi bạn chút ấm áp giữa đêm đông tuyết rơi!",
];

const GIFT_PALETTES = [
  { color: "#e11d48", ribbon: "#fde047" },
  { color: "#0284c7", ribbon: "#fef08a" },
  { color: "#059669", ribbon: "#fde68a" },
  { color: "#d97706", ribbon: "#fef9c3" },
];

const FIRST_FLIGHT_DELAY_MS = 5500;
const MIN_GAP_MS = 26000;
const MAX_GAP_MS = 44000;

export function SantaSleighOverlay({
  enabled,
  sfxVolume = 0.36,
}: SantaSleighOverlayProps) {
  const [flight, setFlight] = useState<SleighFlight | null>(null);
  const [gifts, setGifts] = useState<DroppedGift[]>([]);
  const [activeWish, setActiveWish] = useState<{ id: number; text: string } | null>(null);
  const giftIdRef = useRef(0);
  const wishTimerRef = useRef<number | null>(null);
  const giftTimersRef = useRef<number[]>([]);

  useEffect(() => {
    if (!enabled) return;

    let timerId: number | null = null;
    let endTimerId: number | null = null;
    let flightCounter = 0;
    let disposed = false;

    const clearTimers = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (endTimerId !== null) {
        window.clearTimeout(endTimerId);
        endTimerId = null;
      }
    };

    const scheduleNext = (delayMs: number) => {
      clearTimers();
      timerId = window.setTimeout(() => {
        if (disposed) return;
        const reduced =
          document.documentElement.dataset.reduceAnimation === "true";
        if (document.hidden || reduced) {
          scheduleNext(12000);
          return;
        }

        flightCounter += 1;
        const direction: "ltr" | "rtl" =
          flightCounter % 2 === 1 ? "ltr" : "rtl";
        const topPercent = 10 + Math.round(Math.random() * 14);
        const durationSec = 11 + Math.round(Math.random() * 4);

        setFlight({
          id: flightCounter,
          direction,
          topPercent,
          durationSec,
        });

        endTimerId = window.setTimeout(() => {
          if (disposed) return;
          setFlight(null);
          const nextGap =
            MIN_GAP_MS + Math.round(Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
          scheduleNext(nextGap);
        }, durationSec * 1000 + 400);
      }, delayMs);
    };

    scheduleNext(FIRST_FLIGHT_DELAY_MS);

    const handleVisibility = () => {
      if (document.hidden) {
        clearTimers();
        setFlight(null);
      } else if (timerId === null) {
        scheduleNext(8000);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposed = true;
      clearTimers();
      document.removeEventListener("visibilitychange", handleVisibility);
      if (wishTimerRef.current !== null) {
        window.clearTimeout(wishTimerRef.current);
        wishTimerRef.current = null;
      }
      for (const id of giftTimersRef.current) {
        window.clearTimeout(id);
      }
      giftTimersRef.current = [];
    };
  }, [enabled]);

  if (!enabled || (!flight && gifts.length === 0 && !activeWish)) return null;

  const handleDropGift = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    playFestiveGiftChime(sfxVolume);
    const id = ++giftIdRef.current;
    const palette = GIFT_PALETTES[id % GIFT_PALETTES.length];
    const wish = CHRISTMAS_WISHES[Math.floor(Math.random() * CHRISTMAS_WISHES.length)];
    const x = Math.min(window.innerWidth - 48, Math.max(48, event.clientX));
    const y = Math.min(window.innerHeight - 140, Math.max(40, event.clientY));

    setGifts((prev) => [...prev.slice(-3), { id, x, y, ...palette, wish }]);
    setActiveWish({ id, text: wish });

    const giftTimer = window.setTimeout(() => {
      setGifts((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
    giftTimersRef.current.push(giftTimer);

    if (wishTimerRef.current !== null) {
      window.clearTimeout(wishTimerRef.current);
    }
    wishTimerRef.current = window.setTimeout(() => {
      setActiveWish(null);
      wishTimerRef.current = null;
    }, 4400);
  };

  return (
    <div className="festive-santa-stage">
      {flight && (
        <div
          key={flight.id}
          className={`festive-santa-runner ${flight.direction === "rtl" ? "is-rtl" : "is-ltr"}`}
          style={{
            top: `${flight.topPercent}%`,
            animationDuration: `${flight.durationSec}s`,
          }}
        >
          <button
            type="button"
            onClick={handleDropGift}
            title="Nhấn vào ông già Noel để nhận hộp quà & lời chúc!"
            aria-label="Nhận quà từ ông già Noel"
            className={`festive-santa-bob festive-santa-btn ${flight.direction === "rtl" ? "is-flipped" : ""}`}
          >
          {/* Shimmering magic stardust trail */}
          <span className="festive-santa-trail" />
          <span className="festive-santa-sparkle is-s1" />
          <span className="festive-santa-sparkle is-s2" />
          <span className="festive-santa-sparkle is-s3" />
          <span className="festive-santa-sparkle is-s4" />

          {/* Subtle floating Ho Ho Ho bubble (unflipped so text stays readable) */}
          <span
            className={`festive-santa-hohoho ${flight.direction === "rtl" ? "is-unflip" : ""}`}
          >
            Ho Ho Ho!
          </span>

          {/* Artistic vector Santa sleigh pulled by two galloping reindeer */}
          <svg
            viewBox="0 0 360 112"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="festive-santa-svg"
          >
            <defs>
              <linearGradient id="santa-sleigh-red" x1="28" y1="44" x2="122" y2="86" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f43f5e" />
                <stop offset="1" stopColor="#9f1239" />
              </linearGradient>
              <linearGradient id="santa-gold" x1="20" y1="52" x2="142" y2="96" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fef08a" />
                <stop offset="0.5" stopColor="#fbbf24" />
                <stop offset="1" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="reindeer-coat" x1="175" y1="45" x2="320" y2="85" gradientUnits="userSpaceOnUse">
                <stop stopColor="#d6a374" />
                <stop offset="1" stopColor="#8c5830" />
              </linearGradient>
              <radialGradient id="rudolph-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(334 50) scale(11)">
                <stop stopColor="#ff4d6d" />
                <stop offset="0.45" stopColor="#f43f5e" stopOpacity="0.65" />
                <stop offset="1" stopColor="#f43f5e" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Golden reins connecting sleigh to both reindeer */}
            <path
              d="M95 55 C140 62, 182 54, 214 55 M96 58 C165 72, 245 58, 300 52"
              stroke="url(#santa-gold)"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* Gift sack & presents tucked at the back of the sleigh */}
            <ellipse cx="48" cy="54" rx="15" ry="14" fill="#92400e" />
            <rect x="42" y="42" width="11" height="11" rx="2" fill="#10b981" transform="rotate(-12 42 42)" />
            <path d="M46.5 41.5 L48.5 52.5 M41.5 47.5 L52.5 45.5" stroke="#fef08a" strokeWidth="1.4" />
            <rect x="52" y="45" width="9" height="9" rx="1.8" fill="#38bdf8" transform="rotate(10 52 45)" />
            <path d="M56.5 45 L55 54 M52 49 L61 50.5" stroke="#ffffff" strokeWidth="1.2" />

            {/* Santa Claus */}
            <g className="festive-santa-body">
              {/* Coat */}
              <path d="M68 65 C68 48, 88 46, 94 65 Z" fill="#e11d48" />
              <path d="M72 64 L92 64" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              {/* Waving arm */}
              <path d="M84 53 C92 48, 98 41, 102 36" stroke="#e11d48" strokeWidth="5.2" strokeLinecap="round" />
              <circle cx="103" cy="35" r="3" fill="#ffffff" />
              {/* Head & beard */}
              <circle cx="81" cy="40" r="7" fill="#fed7aa" />
              <path d="M75 42 C76 52, 88 52, 90 42 C87 45, 79 45, 75 42 Z" fill="#ffffff" />
              {/* Smiling rosy cheek & eye */}
              <circle cx="84.2" cy="39" r="1" fill="#1e293b" />
              <circle cx="86" cy="41.2" r="1.4" fill="#fb7185" opacity="0.7" />
              {/* Santa hat */}
              <path d="M73 37 C75 26, 86 25, 90 36 Z" fill="#e11d48" />
              <path d="M75 29 C69 27, 65 30, 62 34" stroke="#e11d48" strokeWidth="4.2" strokeLinecap="round" />
              <circle cx="61" cy="35" r="3" fill="#ffffff" />
              <rect x="72" y="34.5" width="19" height="4" rx="2" fill="#ffffff" />
            </g>

            {/* Curved festive sleigh body */}
            <path
              d="M24 58 C24 76, 40 84, 65 84 L112 84 C124 84, 132 76, 132 63 C124 65, 118 68, 108 68 L62 68 C47 68, 39 58, 34 52 C29 48, 24 51, 24 58 Z"
              fill="url(#santa-sleigh-red)"
              stroke="url(#santa-gold)"
              strokeWidth="2"
            />
            {/* Decorative gold trim on sleigh */}
            <path d="M36 74 C56 78, 86 78, 120 73" stroke="url(#santa-gold)" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
            {/* Sleigh runners & struts */}
            <path d="M48 84 L44 95 M98 84 L96 95" stroke="url(#santa-gold)" strokeWidth="2.4" strokeLinecap="round" />
            <path
              d="M22 95 L128 95 C140 95, 146 86, 141 78 C138 74, 132 75, 131 79"
              stroke="url(#santa-gold)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Back Reindeer */}
            <g className="festive-reindeer is-back">
              {/* Legs */}
              <path className="festive-reindeer-legs-a" d="M196 72 L183 89 M222 72 L236 86" stroke="#784621" strokeWidth="3.4" strokeLinecap="round" />
              <path className="festive-reindeer-legs-b" d="M201 73 L196 91 M218 73 L227 90" stroke="#9a5e32" strokeWidth="3.2" strokeLinecap="round" />
              {/* Body & neck */}
              <ellipse cx="209" cy="67" rx="19" ry="9" fill="url(#reindeer-coat)" />
              <path d="M222 64 L232 49 L239 52 L229 69 Z" fill="url(#reindeer-coat)" />
              {/* Head & tail */}
              <ellipse cx="238" cy="49" rx="7.5" ry="4.8" fill="#b77b4b" />
              <path d="M190 64 C185 61, 184 58, 187 57" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
              {/* Antlers */}
              <path d="M234 45 L230 33 M231 38 L225 36 M236 44 L239 33 M238 38 L244 35" stroke="#fde68a" strokeWidth="1.7" strokeLinecap="round" />
              {/* Red collar bell */}
              <path d="M223 57 L231 61" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />
              <circle cx="231" cy="62" r="2.2" fill="#fbbf24" />
            </g>

            {/* Front Reindeer (Rudolph with glowing red nose!) */}
            <g className="festive-reindeer is-lead">
              {/* Legs */}
              <path className="festive-reindeer-legs-b" d="M282 68 L268 85 M309 68 L324 81" stroke="#784621" strokeWidth="3.5" strokeLinecap="round" />
              <path className="festive-reindeer-legs-a" d="M287 69 L282 88 M305 69 L314 86" stroke="#9a5e32" strokeWidth="3.3" strokeLinecap="round" />
              {/* Body & neck */}
              <ellipse cx="295" cy="63" rx="20" ry="9.5" fill="url(#reindeer-coat)" />
              <path d="M309 60 L320 44 L327 48 L316 65 Z" fill="url(#reindeer-coat)" />
              {/* Head & tail */}
              <ellipse cx="326" cy="47" rx="8" ry="5" fill="#c08454" />
              <path d="M275 60 C270 57, 269 54, 272 53" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
              {/* Antlers */}
              <path d="M321 42 L317 29 M318 35 L312 33 M324 41 L327 29 M326 35 L332 32" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" />
              {/* Red collar & gold bell */}
              <path d="M310 53 L319 57" stroke="#f43f5e" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="319" cy="58" r="2.4" fill="#fbbf24" />
              {/* Rudolph's glowing ruby nose */}
              <circle cx="334" cy="49" r="11" fill="url(#rudolph-glow)" className="festive-rudolph-glow" />
              <circle cx="334" cy="49" r="3" fill="#ff3b5c" />
              <circle cx="335" cy="48.2" r="1" fill="#ffe4e6" />
            </g>
          </svg>
          </button>
        </div>
      )}

      {/* Dropped parachuting Christmas gifts */}
      {gifts.map((gift) => (
        <div
          key={gift.id}
          aria-hidden="true"
          className="festive-gift-drop"
          style={{ left: `${gift.x}px`, top: `${gift.y}px` }}
        >
          <svg viewBox="0 0 40 44" width="34" height="38" fill="none">
            <path d="M8 14 C12 2, 28 2, 32 14" stroke="#fef08a" strokeWidth="1.6" fill="rgba(254, 240, 138, 0.16)" />
            <path d="M10 14 L15 24 M30 14 L25 24" stroke="rgba(254, 240, 138, 0.75)" strokeWidth="1.1" />
            <rect x="10" y="23" width="20" height="17" rx="3" fill={gift.color} />
            <rect x="18.2" y="23" width="3.6" height="17" fill={gift.ribbon} />
            <rect x="10" y="29.5" width="20" height="3.6" fill={gift.ribbon} />
            <path d="M20 23 C17 19, 13 21, 16 23 M20 23 C23 19, 27 21, 24 23" stroke={gift.ribbon} strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
      ))}

      {/* Santa Christmas wish toast */}
      {activeWish && (
        <div key={activeWish.id} role="status" className="festive-wish-toast">
          <span className="festive-wish-icon" aria-hidden="true">🎁</span>
          <span>{activeWish.text}</span>
        </div>
      )}
    </div>
  );
}
