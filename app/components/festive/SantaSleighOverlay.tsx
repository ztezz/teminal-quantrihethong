"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { playFestiveGiftChime } from "@/lib/client/festive-sfx";

export const SUMMON_SANTA_EVENT = "nodeshell:summon-santa";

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

const FIRST_FLIGHT_DELAY_MS = 3500;
const MIN_GAP_MS = 22000;
const MAX_GAP_MS = 38000;

export function SantaSleighOverlay({
  enabled,
  sfxVolume = 0.36,
}: SantaSleighOverlayProps) {
  const [flight, setFlight] = useState<SleighFlight | null>(null);
  const [gifts, setGifts] = useState<DroppedGift[]>([]);
  const [activeWish, setActiveWish] = useState<{ id: number; text: string } | null>(null);
  const giftIdRef = useRef(0);
  const flightCounterRef = useRef(0);
  const wishTimerRef = useRef<number | null>(null);
  const giftTimersRef = useRef<number[]>([]);
  const timerIdRef = useRef<number | null>(null);
  const endTimerIdRef = useRef<number | null>(null);
  const disposedRef = useRef(false);

  const clearFlightTimers = useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (endTimerIdRef.current !== null) {
      window.clearTimeout(endTimerIdRef.current);
      endTimerIdRef.current = null;
    }
  }, []);

  const launchFlight = useCallback(
    (scheduleFollowUp: (delayMs: number) => void) => {
      clearFlightTimers();
      flightCounterRef.current += 1;
      const counter = flightCounterRef.current;
      const direction: "ltr" | "rtl" = counter % 2 === 1 ? "ltr" : "rtl";
      const topPercent = 9 + Math.round(Math.random() * 14);
      const durationSec = 12 + Math.round(Math.random() * 4);

      setFlight({
        id: counter,
        direction,
        topPercent,
        durationSec,
      });

      endTimerIdRef.current = window.setTimeout(() => {
        if (disposedRef.current) return;
        setFlight(null);
        const nextGap =
          MIN_GAP_MS + Math.round(Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
        scheduleFollowUp(nextGap);
      }, durationSec * 1000 + 450);
    },
    [clearFlightTimers],
  );

  useEffect(() => {
    if (!enabled) {
      clearFlightTimers();
      setFlight(null);
      return;
    }

    disposedRef.current = false;

    const scheduleNext = (delayMs: number) => {
      clearFlightTimers();
      timerIdRef.current = window.setTimeout(() => {
        if (disposedRef.current) return;
        const reduced =
          document.documentElement.dataset.reduceAnimation === "true";
        if (document.hidden || reduced) {
          scheduleNext(12000);
          return;
        }
        launchFlight(scheduleNext);
      }, delayMs);
    };

    scheduleNext(FIRST_FLIGHT_DELAY_MS);

    const handleSummon = () => {
      if (disposedRef.current) return;
      launchFlight(scheduleNext);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        clearFlightTimers();
        setFlight(null);
      } else if (timerIdRef.current === null && endTimerIdRef.current === null) {
        scheduleNext(6000);
      }
    };

    window.addEventListener(SUMMON_SANTA_EVENT, handleSummon);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposedRef.current = true;
      clearFlightTimers();
      window.removeEventListener(SUMMON_SANTA_EVENT, handleSummon);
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
  }, [enabled, clearFlightTimers, launchFlight]);

  if (!enabled || (!flight && gifts.length === 0 && !activeWish)) return null;

  const handleDropGift = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    playFestiveGiftChime(sfxVolume);
    const id = ++giftIdRef.current;
    const wish = CHRISTMAS_WISHES[Math.floor(Math.random() * CHRISTMAS_WISHES.length)];
    const x = Math.min(window.innerWidth - 48, Math.max(48, event.clientX));
    const y = Math.min(window.innerHeight - 140, Math.max(40, event.clientY));

    setGifts((prev) => [...prev.slice(-3), { id, x, y, wish }]);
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
            <span className="festive-santa-sparkle is-s5" />
            <span className="festive-santa-sparkle is-s6" />

            {/* Floating Ho Ho Ho bubble (unflipped so text always reads L->R) */}
            <span
              className={`festive-santa-hohoho ${flight.direction === "rtl" ? "is-unflip" : ""}`}
            >
              Ho Ho Ho!
            </span>

            {/* Unified Storybook Multi-Layer Animated Santa Sleigh + Galloping Reindeer Convoy */}
            <div className="festive-santa-convoy" aria-hidden="true">
              {/* Shimmering golden magic reins linking Santa's sleigh hook to both galloping reindeer */}
              <svg
                viewBox="0 0 440 150"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="festive-santa-reins"
              >
                <defs>
                  <linearGradient id="santa-rein-gold" x1="168" y1="74" x2="392" y2="60" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fde68a" stopOpacity="0.95" />
                    <stop offset="0.5" stopColor="#f59e0b" stopOpacity="0.9" />
                    <stop offset="1" stopColor="#fef08a" stopOpacity="0.95" />
                  </linearGradient>
                </defs>
                {/* Upper golden magic rein from sleigh prow ring to Rudolph's collar */}
                <path
                  d="M174 74 C236 86, 312 72, 392 61"
                  stroke="url(#santa-rein-gold)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                {/* Lower golden harness tether through companion reindeer to Rudolph */}
                <path
                  d="M178 82 C218 90, 250 82, 276 74 C318 74, 354 71, 384 67"
                  stroke="url(#santa-rein-gold)"
                  strokeWidth="1.45"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                {/* Shimmering magic dust pulse traveling along reins */}
                <path
                  d="M174 74 C236 86, 312 72, 392 61"
                  stroke="#fffbeb"
                  strokeWidth="1.5"
                  strokeDasharray="6 28"
                  strokeLinecap="round"
                  className="festive-santa-rein-shimmer"
                />
              </svg>

              {/* Layer 1: Storybook Illustrated Santa Claus & Ornate Gift Sleigh */}
              <div className="festive-santa-sleigh-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/noel/santa-sleigh.webp"
                  alt=""
                  draggable={false}
                  className="festive-santa-sleigh-img"
                />
                {/* Pulsing warm amber glow over the sleigh's brass prow lantern */}
                <span className="festive-sleigh-lantern-orb" />
              </div>

              {/* Layer 2: Companion Storybook Reindeer (Mid-air gallop, phase-offset) */}
              <div className="festive-reindeer-wrap is-back">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/noel/reindeer-companion.webp"
                  alt=""
                  draggable={false}
                  className="festive-reindeer-img"
                />
              </div>

              {/* Layer 3: Lead Storybook Reindeer — Rudolph with Pulsing Ruby Nose */}
              <div className="festive-reindeer-wrap is-lead">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/noel/reindeer-rudolph.webp"
                  alt=""
                  draggable={false}
                  className="festive-reindeer-img"
                />
                <span className="festive-rudolph-nose-orb" />
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Dropped parachuting storybook Christmas gifts */}
      {gifts.map((gift) => (
        <div
          key={gift.id}
          aria-hidden="true"
          className="festive-gift-drop"
          style={{ left: `${gift.x}px`, top: `${gift.y}px` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/festive/noel/santa-gift.webp"
            alt=""
            draggable={false}
            className="festive-gift-drop-img"
          />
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
