"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { playNewYearChime } from "@/lib/client/festive-sfx";

interface NewYearDecorOverlayProps {
  enabled: boolean;
  musicPlaying?: boolean;
  sfxVolume?: number;
}

type LanternMode = "warm" | "chase" | "sparkle";

interface AmbientBokeh {
  id: string;
  left: string;
  top: string;
  size: number;
  color: string;
  delay: string;
  duration: string;
}

interface BlossomCluster {
  cx: number;
  cy: number;
  r: number;
  delay: string;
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

const LANTERN_MODE_CYCLE: LanternMode[] = ["warm", "chase", "sparkle"];

const LANTERN_MODE_LABELS: Record<LanternMode, string> = {
  warm: "Đèn xuân ấm áp",
  chase: "Đèn lồng đuổi sáng",
  sparkle: "Lễ hội rực rỡ",
};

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

const BLOSSOM_CLUSTERS: BlossomCluster[] = [
  { cx: 108, cy: 52, r: 9.5, delay: "0s" },
  { cx: 82, cy: 70, r: 8.5, delay: "0.25s" },
  { cx: 136, cy: 68, r: 9, delay: "0.5s" },
  { cx: 60, cy: 96, r: 9.5, delay: "0.75s" },
  { cx: 100, cy: 94, r: 10, delay: "1.0s" },
  { cx: 152, cy: 96, r: 9, delay: "0.35s" },
  { cx: 126, cy: 112, r: 8.5, delay: "0.65s" },
  { cx: 74, cy: 122, r: 9.2, delay: "0.9s" },
  { cx: 46, cy: 132, r: 8.2, delay: "1.2s" },
  { cx: 168, cy: 126, r: 8.8, delay: "0.15s" },
  { cx: 108, cy: 138, r: 9, delay: "0.45s" },
  { cx: 142, cy: 148, r: 8.4, delay: "0.85s" },
  { cx: 66, cy: 154, r: 8.6, delay: "1.1s" },
];

const PETAL_BURST_VECTORS = [
  { id: "p1", tx: "-48px", ty: "-30px" },
  { id: "p2", tx: "0px", ty: "-52px" },
  { id: "p3", tx: "48px", ty: "-30px" },
  { id: "p4", tx: "-56px", ty: "6px" },
  { id: "p5", tx: "56px", ty: "6px" },
  { id: "p6", tx: "-34px", ty: "32px" },
  { id: "p7", tx: "34px", ty: "32px" },
];

const FIRST_LIXI_DELAY_MS = 6500;
const MIN_LIXI_GAP_MS = 28000;
const MAX_LIXI_GAP_MS = 46000;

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
          <stop stopColor="#fbbf24" stopOpacity="0.4" />
          <stop offset="0.48" stopColor="#f43f5e" stopOpacity="0.18" />
          <stop offset="1" stopColor="#f43f5e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 0 L126 0 C92 14 66 30 48 48 C30 66 14 92 0 126 Z" fill={`url(#ny-corner-grad-${corner})`} />
      {/* Traditional auspicious golden filigree lines */}
      <g stroke="rgba(253, 224, 71, 0.52)" strokeLinecap="round" strokeWidth="1.2">
        <path d="M8 8 L76 8 C84 8 88 12 88 18 C88 24 83 28 76 28 L66 28" />
        <path d="M8 8 L8 76 C8 84 12 88 18 88 C24 88 28 83 28 76 L28 66" />
        <path d="M18 18 L54 18 M18 18 L18 54" strokeOpacity="0.65" />
        <circle cx="38" cy="38" r="4.5" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}

function TetBlossomTree({
  kind,
  lanternMode,
  musicPlaying,
  burstId,
  modeToast,
  onCycleMode,
}: {
  kind: "dao" | "mai";
  lanternMode: LanternMode;
  musicPlaying: boolean;
  burstId: number;
  modeToast: string | null;
  onCycleMode: () => void;
}) {
  const isDao = kind === "dao";
  const side = isDao ? "left" : "right";
  const idPrefix = `tet-${kind}`;
  const tempoScale = musicPlaying ? 0.68 : 1.16;

  const petalOuter = isDao ? "#fb7185" : "#fbbf24";
  const petalInner = isDao ? "#fda4af" : "#fef08a";
  const petalCenter = isDao ? "#fef08a" : "#f59e0b";
  const burstColor = isDao ? "#fda4af" : "#fde047";

  return (
    <div
      className={`festive-tree-stage is-${side} is-new-year-tree is-mode-${lanternMode} ${
        musicPlaying ? "is-music-playing" : "is-music-idle"
      }`}
    >
      <span className="festive-tree-aura is-new-year-aura" />

      {modeToast && (
        <span className="festive-tree-toast is-new-year-toast" role="status">
          {modeToast}
        </span>
      )}

      {burstId > 0 && (
        <div key={burstId} className="festive-tree-burst" aria-hidden="true">
          {PETAL_BURST_VECTORS.map((vec, i) => (
            <span
              key={vec.id}
              className="festive-tree-burst-star"
              style={
                {
                  "--tx": vec.tx,
                  "--ty": vec.ty,
                  backgroundColor: i % 2 === 0 ? burstColor : "#fde047",
                  boxShadow: `0 0 10px ${burstColor}`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onCycleMode}
        title={`Nhấn vào cây ${isDao ? "Hoa Đào" : "Hoa Mai"} để đổi ánh đèn xuân (${LANTERN_MODE_LABELS[lanternMode]})`}
        aria-label={`Đổi hiệu ứng đèn cây ${isDao ? "Hoa Đào" : "Hoa Mai"}`}
        className="festive-tree-trigger"
      >
        <svg
          viewBox="0 0 220 290"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="festive-tree-svg"
        >
          <defs>
            <linearGradient id={`${idPrefix}-pot`} x1="74" y1="218" x2="146" y2="274" gradientUnits="userSpaceOnUse">
              <stop stopColor="#e11d48" />
              <stop offset="0.55" stopColor="#9f1239" />
              <stop offset="1" stopColor="#6b0f26" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-gold`} x1="70" y1="216" x2="150" y2="230" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fef08a" />
              <stop offset="0.5" stopColor="#fbbf24" />
              <stop offset="1" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-trunk`} x1="100" y1="70" x2="122" y2="224" gradientUnits="userSpaceOnUse">
              <stop stopColor="#78350f" />
              <stop offset="1" stopColor="#451a03" />
            </linearGradient>
            <radialGradient id={`${idPrefix}-lantern-glow`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(18)">
              <stop stopColor="#fde047" stopOpacity="0.85" />
              <stop offset="0.5" stopColor="#f43f5e" stopOpacity="0.35" />
              <stop offset="1" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft golden pedestal glow */}
          <ellipse cx="110" cy="274" rx="72" ry="10" fill="rgba(251, 191, 36, 0.16)" />

          {/* Ceramic Tết Pot */}
          <path
            d="M72 222 L148 222 L138 272 Q110 278 82 272 Z"
            fill={`url(#${idPrefix}-pot)`}
            stroke={`url(#${idPrefix}-gold)`}
            strokeWidth="1.8"
          />
          <rect x="66" y="214" width="88" height="10" rx="5" fill={`url(#${idPrefix}-gold)`} />
          {/* Golden diamond motif on pot */}
          <path
            d="M110 232 L123 246 L110 260 L97 246 Z"
            fill="rgba(254, 240, 138, 0.2)"
            stroke="#fde047"
            strokeWidth="1.4"
          />
          <circle cx="110" cy="246" r="3" fill="#fef08a" />

          {/* Artistic gnarled bonsai branches */}
          <path
            d="M110 215 C106 186, 118 166, 110 132 C104 106, 114 82, 108 54"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <path
            d="M108 164 C86 154, 68 144, 46 132"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="5.8"
            strokeLinecap="round"
          />
          <path
            d="M112 152 C134 142, 152 136, 170 126"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="5.4"
            strokeLinecap="round"
          />
          <path
            d="M109 120 C88 108, 72 102, 58 94"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <path
            d="M110 112 C128 98, 142 94, 156 88"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M108 86 C96 76, 88 72, 80 68"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d="M109 82 C122 72, 130 70, 138 66"
            stroke={`url(#${idPrefix}-trunk)`}
            strokeWidth="3.8"
            strokeLinecap="round"
          />

          {/* Hanging glowing miniature red lanterns */}
          {[
            { x: 64, y: 162, delay: "0s" },
            { x: 152, y: 156, delay: "0.55s" },
            { x: 108, y: 108, delay: "1.1s" },
          ].map((lantern, idx) => {
            const delay =
              lanternMode === "chase"
                ? `${(idx * 0.25 * tempoScale).toFixed(2)}s`
                : lantern.delay;
            const dur =
              lanternMode === "sparkle"
                ? `${(1.1 * tempoScale).toFixed(2)}s`
                : `${(2.0 * tempoScale).toFixed(2)}s`;
            return (
              <g key={`${idPrefix}-l-${idx}`}>
                <line
                  x1={lantern.x}
                  y1={lantern.y - 16}
                  x2={lantern.x}
                  y2={lantern.y - 6}
                  stroke="#fde047"
                  strokeWidth="1.3"
                />
                <circle
                  cx={lantern.x}
                  cy={lantern.y}
                  r="16"
                  fill={`url(#${idPrefix}-lantern-glow)`}
                  className="festive-bulb-halo"
                  style={{ animationDelay: delay, animationDuration: dur }}
                />
                <ellipse
                  cx={lantern.x}
                  cy={lantern.y}
                  rx="7.5"
                  ry="9.5"
                  fill="#e11d48"
                  stroke="#fde047"
                  strokeWidth="1.2"
                  className="festive-bulb-core"
                  style={{ animationDelay: delay, animationDuration: dur }}
                />
                <line
                  x1={lantern.x}
                  y1={lantern.y + 9.5}
                  x2={lantern.x}
                  y2={lantern.y + 18}
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Rich 5-petal blossom clusters */}
          {BLOSSOM_CLUSTERS.map((b, idx) => {
            const baseDelay = Number.parseFloat(b.delay);
            const delay =
              lanternMode === "chase"
                ? `${((idx * 0.12) * tempoScale).toFixed(2)}s`
                : `${baseDelay.toFixed(2)}s`;
            const dur =
              lanternMode === "sparkle"
                ? `${(1.0 * tempoScale).toFixed(2)}s`
                : `${(2.2 * tempoScale).toFixed(2)}s`;
            const p = b.r * 0.56;
            return (
              <g key={`${idPrefix}-b-${idx}`}>
                <circle
                  cx={b.cx}
                  cy={b.cy}
                  r={b.r * 1.45}
                  fill={petalOuter}
                  opacity="0.18"
                  className="festive-bulb-halo"
                  style={{ animationDelay: delay, animationDuration: dur }}
                />
                <circle cx={b.cx} cy={b.cy - p} r={b.r * 0.44} fill={petalOuter} />
                <circle cx={b.cx + p * 0.95} cy={b.cy - p * 0.3} r={b.r * 0.44} fill={petalInner} />
                <circle cx={b.cx + p * 0.58} cy={b.cy + p * 0.8} r={b.r * 0.44} fill={petalOuter} />
                <circle cx={b.cx - p * 0.58} cy={b.cy + p * 0.8} r={b.r * 0.44} fill={petalInner} />
                <circle cx={b.cx - p * 0.95} cy={b.cy - p * 0.3} r={b.r * 0.44} fill={petalOuter} />
                <circle cx={b.cx} cy={b.cy} r={b.r * 0.3} fill={petalCenter} />
              </g>
            );
          })}
        </svg>
      </button>
    </div>
  );
}

export function NewYearDecorOverlay({
  enabled,
  musicPlaying = false,
  sfxVolume = 0.36,
}: NewYearDecorOverlayProps) {
  const [lanternMode, setLanternMode] = useState<LanternMode>("warm");
  const [leftBurstId, setLeftBurstId] = useState(0);
  const [rightBurstId, setRightBurstId] = useState(0);
  const [toastSide, setToastSide] = useState<"left" | "right" | null>(null);
  const [flight, setFlight] = useState<LiXiFlight | null>(null);
  const [coins, setCoins] = useState<DroppedCoin[]>([]);
  const [activeWish, setActiveWish] = useState<{ id: number; text: string } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const wishTimerRef = useRef<number | null>(null);
  const coinTimersRef = useRef<number[]>([]);
  const coinIdRef = useRef(0);

  // Periodic flying Bao Li Xi across the upper sky
  useEffect(() => {
    if (!enabled) return;

    let timerId: number | null = null;
    let endTimerId: number | null = null;
    let counter = 0;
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
        counter += 1;
        const direction: "ltr" | "rtl" = counter % 2 === 1 ? "ltr" : "rtl";
        const topPercent = 11 + Math.round(Math.random() * 14);
        const durationSec = 11 + Math.round(Math.random() * 4);
        setFlight({ id: counter, direction, topPercent, durationSec });

        endTimerId = window.setTimeout(() => {
          if (disposed) return;
          setFlight(null);
          const nextGap =
            MIN_LIXI_GAP_MS +
            Math.round(Math.random() * (MAX_LIXI_GAP_MS - MIN_LIXI_GAP_MS));
          scheduleNext(nextGap);
        }, durationSec * 1000 + 400);
      }, delayMs);
    };

    scheduleNext(FIRST_LIXI_DELAY_MS);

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
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (wishTimerRef.current !== null) {
        window.clearTimeout(wishTimerRef.current);
      }
      for (const id of coinTimersRef.current) {
        window.clearTimeout(id);
      }
      coinTimersRef.current = [];
    };
  }, [enabled]);

  if (!enabled) return null;

  const handleCycleMode = (side: "left" | "right") => {
    playNewYearChime(sfxVolume);
    setLanternMode((current) => {
      const nextIndex =
        (LANTERN_MODE_CYCLE.indexOf(current) + 1) % LANTERN_MODE_CYCLE.length;
      return LANTERN_MODE_CYCLE[nextIndex];
    });
    if (side === "left") {
      setLeftBurstId((n) => n + 1);
    } else {
      setRightBurstId((n) => n + 1);
    }
    setToastSide(side);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastSide(null);
      toastTimerRef.current = null;
    }, 1800);
  };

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
    }, 2200);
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

        {/* Flanking Hoa Đào (Left) & Hoa Mai (Right) Trees */}
        <TetBlossomTree
          kind="dao"
          lanternMode={lanternMode}
          musicPlaying={musicPlaying}
          burstId={leftBurstId}
          modeToast={toastSide === "left" ? LANTERN_MODE_LABELS[lanternMode] : null}
          onCycleMode={() => handleCycleMode("left")}
        />
        <TetBlossomTree
          kind="mai"
          lanternMode={lanternMode}
          musicPlaying={musicPlaying}
          burstId={rightBurstId}
          modeToast={toastSide === "right" ? LANTERN_MODE_LABELS[lanternMode] : null}
          onCycleMode={() => handleCycleMode("right")}
        />
      </div>

      {/* Flying Interactive Bao Lì Xì */}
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
                <span
                  className={`festive-santa-hohoho ${
                    flight.direction === "rtl" ? "is-unflip" : ""
                  }`}
                >
                  Chúc Mừng Năm Mới!
                </span>

                <svg
                  viewBox="0 0 180 96"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="festive-lixi-svg"
                >
                  <defs>
                    <linearGradient id="lixi-red" x1="62" y1="18" x2="128" y2="80" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#f43f5e" />
                      <stop offset="1" stopColor="#9f1239" />
                    </linearGradient>
                    <linearGradient id="lixi-gold" x1="58" y1="18" x2="132" y2="82" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#fef08a" />
                      <stop offset="0.5" stopColor="#fbbf24" />
                      <stop offset="1" stopColor="#d97706" />
                    </linearGradient>
                  </defs>

                  {/* Golden auspicious wings / cloud ribbons */}
                  <path
                    d="M66 44 C46 32, 34 38, 26 48 C38 50, 48 52, 66 56"
                    fill="rgba(253, 224, 71, 0.28)"
                    stroke="url(#lixi-gold)"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M124 44 C144 32, 156 38, 164 48 C152 50, 142 52, 124 56"
                    fill="rgba(253, 224, 71, 0.28)"
                    stroke="url(#lixi-gold)"
                    strokeWidth="1.6"
                  />

                  {/* Lucky Red Envelope Body */}
                  <rect
                    x="68"
                    y="16"
                    width="54"
                    height="68"
                    rx="7"
                    fill="url(#lixi-red)"
                    stroke="url(#lixi-gold)"
                    strokeWidth="2.2"
                  />
                  {/* Envelope flap */}
                  <path
                    d="M68 24 Q95 44 122 24"
                    stroke="url(#lixi-gold)"
                    strokeWidth="1.8"
                    fill="rgba(159, 18, 57, 0.55)"
                  />
                  {/* Golden coin seal in center */}
                  <circle cx="95" cy="46" r="12" fill="url(#lixi-gold)" />
                  <rect x="91" y="42" width="8" height="8" rx="1" fill="#9f1239" />
                  {/* Hanging silk tassel */}
                  <path d="M95 84 L95 94" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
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
              <svg viewBox="0 0 38 38" width="32" height="32" fill="none">
                <circle cx="19" cy="19" r="15" fill="#fbbf24" stroke="#fef08a" strokeWidth="2" />
                <circle cx="19" cy="19" r="11" stroke="#b45309" strokeWidth="1.2" strokeDasharray="3 2" />
                <rect x="14.5" y="14.5" width="9" height="9" rx="1.2" fill="#9f1239" stroke="#fef08a" strokeWidth="1.2" />
              </svg>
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
