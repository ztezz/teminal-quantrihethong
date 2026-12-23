import { getLunarYearCanChi } from "./vietnam-clock";

export const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh";

/** Mùng 1 Tết Nguyên Đán Đinh Mùi 2027 — 06/02/2027 00:00:00 GMT+7 */
export const TET_2027_TARGET_ISO = "2027-02-06T00:00:00+07:00";
export const TET_2027_TARGET_MS = Date.parse(TET_2027_TARGET_ISO);

/** Tết Dương Lịch 2027 — 01/01/2027 00:00:00 GMT+7 */
export const NEW_YEAR_2027_TARGET_ISO = "2027-01-01T00:00:00+07:00";
export const NEW_YEAR_2027_TARGET_MS = Date.parse(NEW_YEAR_2027_TARGET_ISO);

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const SECOND_MS = 1000;

const fullDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: VIETNAM_TIMEZONE,
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export interface TetCountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isArrived: boolean;
}

export interface TetTargetPreset {
  id: "tet-2027" | "solar-2027" | "demo-10s";
  label: string;
  year: number;
  canChi: string;
  solarDateLabel: string;
  targetMs: number;
}

export function getTet2027Preset(): TetTargetPreset {
  return {
    id: "tet-2027",
    label: "Tết Nguyên Đán 2027",
    year: 2027,
    canChi: getLunarYearCanChi(2027),
    solarDateLabel: "06/02/2027 · 00:00:00 GMT+7",
    targetMs: TET_2027_TARGET_MS,
  };
}

export function getSolarNewYear2027Preset(): TetTargetPreset {
  return {
    id: "solar-2027",
    label: "Tết Dương Lịch 2027",
    year: 2027,
    canChi: getLunarYearCanChi(2027),
    solarDateLabel: "01/01/2027 · 00:00:00 GMT+7",
    targetMs: NEW_YEAR_2027_TARGET_MS,
  };
}

export function createDemoTet2027Preset(nowMs: number, seconds = 10): TetTargetPreset {
  return {
    id: "demo-10s",
    label: "Xem trước Giao Thừa 2027",
    year: 2027,
    canChi: getLunarYearCanChi(2027),
    solarDateLabel: `Đếm ngược thử ${seconds} giây`,
    targetMs: nowMs + seconds * SECOND_MS,
  };
}

/**
 * Calculates remaining days, hours, minutes, and seconds until `targetMs`.
 * Once `nowMs >= targetMs`, returns zeros with `isArrived: true` so the clock stops cleanly.
 */
export function calculateTetCountdown(
  nowMs: number,
  targetMs: number = TET_2027_TARGET_MS,
): TetCountdownSnapshot {
  const diffMs = targetMs - nowMs;
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      isArrived: true,
    };
  }

  const days = Math.floor(diffMs / DAY_MS);
  const hours = Math.floor((diffMs % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((diffMs % HOUR_MS) / MINUTE_MS);
  const seconds = Math.floor((diffMs % MINUTE_MS) / SECOND_MS);

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs: diffMs,
    isArrived: false,
  };
}

export function formatVietnamFullDate(now: Date): string {
  const formatted = fullDateFormatter.format(now);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function padTwo(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}
