"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { playNewYearChime } from "@/lib/client/festive-sfx";

export const SUMMON_LIXI_EVENT = "nodeshell:summon-lixi";

interface NewYearDecorOverlayProps {
  enabled: boolean;
  musicPlaying?: boolean;
  sfxVolume?: number;
}

interface AmbientBokeh {
  id: string;
  left: string;
  top: string;
  size: number;
  color: string;
  delay: string;
  duration: string;
}

interface LiXiFlight {
  id: number;
  direction: "ltr" | "rtl";
  topPercent: number;
  durationSec: number;
}

interface DroppedCoin {
  id: number;
  x: number;
  y: number;
}

const TET_WISHES = [
  "Quẻ Đại Cát: An Khang Thịnh Vượng — Server mượt mà, tài lộc đầy nhà!",
  "Lì xì may mắn: Vạn Sự Như Ý — Code không bug, uptime luôn 99.99%!",
  "Chúc Mừng Năm Mới: Tấn Tài Tấn Lộc — Dự án hanh thông, thăng hoa rực rỡ!",
  "Quẻ Thượng Cát: Xuân An Lành — Sức khỏe dồi dào, hạnh phúc tràn đầy!",
  "Lộc đầu xuân: Mã Đáo Thành Công — Triển khai phát nào chuẩn phát đó!",
  "Quẻ Như Ý: Phú Quý Cát Tường — Bình an, may mắn suốt cả năm mới!",
];

const NEW_YEAR_AMBIENT: AmbientBokeh[] = [
  { id: "ny1", left: "7%", top: "15%", size: 5, color: "#fbbf24", delay: "0s", duration: "2.8s" },
  { id: "ny2", left: "18%", top: "26%", size: 4, color: "#fb7185", delay: "0.7s", duration: "3.2s" },
  { id: "ny3", left: "29%", top: "13%", size: 4.5, color: "#fde047", delay: "1.2s", duration: "2.6s" },
  { id: "ny4", left: "42%", top: "19%", size: 4, color: "#f43f5e", delay: "0.4s", duration: "3.0s" },
  { id: "ny5", left: "56%", top: "12%", size: 5, color: "#fbbf24", delay: "1.6s", duration: "2.9s" },
  { id: "ny6", left: "68%", top: "17%", size: 4, color: "#f472b6", delay: "0.9s", duration: "3.3s" },
  { id: "ny7", left: "81%", top: "14%", size: 5, color: "#fde047", delay: "1.4s", duration: "2.7s" },
  { id: "ny8", left: "92%", top: "24%", size: 4.5, color: "#fb7185", delay: "0.3s", duration: "3.1s" },
  { id: "ny9", left: "12%", top: "54%", size: 4, color: "#fde047", delay: "1.5s", duration: "3.4s" },
  { id: "ny10", left: "87%", top: "52%", size: 4.5, color: "#fbbf24", delay: "0.8s", duration: "2.9s" },
  { id: "ny11", left: "23%", top: "74%", size: 4, color: "#f472b6", delay: "1.1s", duration: "2.8s" },
  { id: "ny12", left: "76%", top: "76%", size: 4.5, color: "#fde047", delay: "0.5s", duration: "3.2s" },
];

const FIRST_LIXI_DELAY_MS = 5000;
const MIN_LIXI_GAP_MS = 24000;
const MAX_LIXI_GAP_MS = 40000;

function NewYearCornerOrnament({ corner }: { corner: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`festive-frost-corner is-new-year is-${corner}`}
    >
      <defs>
        <radialGradient id={`ny-corner-grad-${corner}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(8 8) scale(130)">
          <stop stopColor="#fbbf24" stopOpacity="0.34" />
          <stop offset="0.48" stopColor="#f43f5e" stopOpacity="0.14" />
          <stop offset="1" stopColor="#f43f5e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 0 L126 0 C92 14 66 30 48 48 C30 66 14 92 0 126 Z" fill={`url(#ny-corner-grad-${corner})`} />
      {/* Traditional auspicious golden filigree lines */}
      <g stroke="rgba(253, 224, 71, 0.45)" strokeLinecap="round" strokeWidth="1.2">
        <path d="M8 8 L76 8 C84 8 88 12 88 18 C88 24 83 28 76 28 L66 28" />
        <path d="M8 8 L8 76 C8 84 12 88 18 88 C24 88 28 83 28 76 L28 66" />
        <path d="M18 18 L54 18 M18 18 L18 54" strokeOpacity="0.62" />
        <circle cx="38" cy="38" r="4.5" strokeOpacity="0.55" />
      </g>
    </svg>
  );
}

export function NewYearDecorOverlay({
  enabled,
  musicPlaying = false,
  sfxVolume = 0.36,
}: NewYearDecorOverlayProps) {
  const [flight, setFlight] = useState<LiXiFlight | null>(null);
  const [coins, setCoins] = useState<DroppedCoin[]>([]);
  const [activeWish, setActiveWish] = useState<{ id: number; text: string } | null>(null);

  const wishTimerRef = useRef<number | null>(null);
  const coinTimersRef = useRef<number[]>([]);
  const coinIdRef = useRef(0);
  const flightCounterRef = useRef(0);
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
      const topPercent = 10 + Math.round(Math.random() * 14);
      const durationSec = 11 + Math.round(Math.random() * 4);
      setFlight({ id: counter, direction, topPercent, durationSec });

      endTimerIdRef.current = window.setTimeout(() => {
        if (disposedRef.current) return;
        setFlight(null);
        const nextGap =
          MIN_LIXI_GAP_MS +
          Math.round(Math.random() * (MAX_LIXI_GAP_MS - MIN_LIXI_GAP_MS));
        scheduleFollowUp(nextGap);
      }, durationSec * 1000 + 450);
    },
    [clearFlightTimers],
  );

  // Periodic & on-demand flying Bao Lì Xì convoy across the upper sky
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

    scheduleNext(FIRST_LIXI_DELAY_MS);

    const handleSummon = () => {
      if (disposedRef.current) return;
      launchFlight(scheduleNext);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        clearFlightTimers();
        setFlight(null);
      } else if (timerIdRef.current === null && endTimerIdRef.current === null) {
        scheduleNext(7000);
      }
    };

    window.addEventListener(SUMMON_LIXI_EVENT, handleSummon);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposedRef.current = true;
      clearFlightTimers();
      window.removeEventListener(SUMMON_LIXI_EVENT, handleSummon);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (wishTimerRef.current !== null) {
        window.clearTimeout(wishTimerRef.current);
      }
      for (const id of coinTimersRef.current) {
        window.clearTimeout(id);
      }
      coinTimersRef.current = [];
    };
  }, [enabled, clearFlightTimers, launchFlight]);

  if (!enabled) return null;

  const handleClickLiXi = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    playNewYearChime(sfxVolume);
    const id = ++coinIdRef.current;
    const x = Math.min(window.innerWidth - 48, Math.max(48, event.clientX));
    const y = Math.min(window.innerHeight - 140, Math.max(40, event.clientY));
    const wish = TET_WISHES[Math.floor(Math.random() * TET_WISHES.length)];

    setCoins((prev) => [...prev.slice(-3), { id, x, y }]);
    setActiveWish({ id, text: wish });

    const coinTimer = window.setTimeout(() => {
      setCoins((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
    coinTimersRef.current.push(coinTimer);

    if (wishTimerRef.current !== null) {
      window.clearTimeout(wishTimerRef.current);
    }
    wishTimerRef.current = window.setTimeout(() => {
      setActiveWish(null);
      wishTimerRef.current = null;
    }, 4600);
  };

  return (
    <>
      <div
        className={`festive-christmas-backdrop is-new-year-backdrop ${
          musicPlaying ? "is-music-playing" : "is-music-idle"
        }`}
      >
        {/* Warm Lunar Aurora */}
        <div aria-hidden="true" className="festive-aurora-layer is-new-year-aurora">
          <span className="festive-aurora-ribbon is-ny-one" />
          <span className="festive-aurora-ribbon is-ny-two" />
        </div>

        {/* 4 Golden Auspicious Corners */}
        <div aria-hidden="true">
          <NewYearCornerOrnament corner="tl" />
          <NewYearCornerOrnament corner="tr" />
          <NewYearCornerOrnament corner="bl" />
          <NewYearCornerOrnament corner="br" />
        </div>

        {/* Warm festive bokeh lights */}
        <div aria-hidden="true" className="festive-ambient-lights">
          {NEW_YEAR_AMBIENT.map((light) => {
            const baseDur = Number.parseFloat(light.duration);
            const scaledDur = `${(baseDur * (musicPlaying ? 0.72 : 1.15)).toFixed(2)}s`;
            return (
              <span
                key={light.id}
                className="festive-ambient-dot"
                style={{
                  left: light.left,
                  top: light.top,
                  width: `${light.size}px`,
                  height: `${light.size}px`,
                  backgroundColor: light.color,
                  boxShadow: `0 0 ${light.size * (musicPlaying ? 3.8 : 2.8)}px ${light.size * 0.9}px ${light.color}`,
                  animationDelay: light.delay,
                  animationDuration: scaledDur,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Flying Hand-Painted Interactive Bao Lì Xì & Golden Cloud Convoy */}
      {(flight || coins.length > 0 || activeWish) && (
        <div className="festive-santa-stage">
          {flight && (
            <div
              key={flight.id}
              className={`festive-santa-runner festive-lixi-runner ${
                flight.direction === "rtl" ? "is-rtl" : "is-ltr"
              }`}
              style={{
                top: `${flight.topPercent}%`,
                animationDuration: `${flight.durationSec}s`,
              }}
            >
              <button
                type="button"
                onClick={handleClickLiXi}
                title="Nhấn vào bao lì xì để rút quẻ & nhận lời chúc năm mới!"
                aria-label="Mở bao lì xì may mắn năm mới"
                className={`festive-santa-bob festive-santa-btn ${
                  flight.direction === "rtl" ? "is-flipped" : ""
                }`}
              >
                <span className="festive-santa-trail" />
                <span className="festive-santa-sparkle is-s1" />
                <span className="festive-santa-sparkle is-s2" />
                <span className="festive-santa-sparkle is-s3" />
                <span className="festive-santa-sparkle is-s4" />
                <span
                  className={`festive-santa-hohoho ${
                    flight.direction === "rtl" ? "is-unflip" : ""
                  }`}
                >
                  Chúc Mừng Năm Mới!
                </span>

                {/* Hand-Painted Flying Tết Fortune Cloud with Red Lì Xì, Lantern & Gold Ingots */}
                <div className="festive-tet-flyer" aria-hidden="true">
                  <svg viewBox="0 0 240 112" fill="none" className="festive-tet-cloud-svg">
                    <defs>
                      <linearGradient id="tet-cloud-grad" x1="20" y1="68" x2="220" y2="100" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#fef08a" stopOpacity="0.88" />
                        <stop offset="0.52" stopColor="#fbbf24" stopOpacity="0.92" />
                        <stop offset="1" stopColor="#f59e0b" stopOpacity="0.82" />
                      </linearGradient>
                    </defs>
                    {/* Golden auspicious cloud ribbon carrying the Tết gifts */}
                    <path
                      d="M14 82 C36 66, 60 66, 80 74 C98 56, 134 54, 156 68 C176 58, 204 64, 224 78 C210 92, 184 96, 152 94 C118 98, 72 98, 40 92 C24 90, 14 87, 14 82 Z"
                      fill="url(#tet-cloud-grad)"
                      stroke="#fffbeb"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M44 82 Q76 74 106 82 M136 80 Q168 73 198 81"
                      stroke="#b45309"
                      strokeOpacity="0.4"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/festive/tet/charm-lantern.webp"
                    alt=""
                    draggable={false}
                    className="festive-tet-flyer-lantern"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/festive/tet/charm-lixi.webp"
                    alt=""
                    draggable={false}
                    className="festive-tet-flyer-lixi"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/festive/tet/charm-gold-ingots.webp"
                    alt=""
                    draggable={false}
                    className="festive-tet-flyer-ingots"
                  />
                </div>
              </button>
            </div>
          )}

          {coins.map((coin) => (
            <div
              key={coin.id}
              aria-hidden="true"
              className="festive-gift-drop"
              style={{ left: `${coin.x}px`, top: `${coin.y}px` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/charm-gold-ingots.webp"
                alt=""
                draggable={false}
                className="festive-gift-drop-img"
              />
            </div>
          ))}

          {activeWish && (
            <div key={activeWish.id} role="status" className="festive-wish-toast is-new-year-wish">
              <span className="festive-wish-icon" aria-hidden="true">🧧</span>
              <span>{activeWish.text}</span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
